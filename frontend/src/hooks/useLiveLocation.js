import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../services/api';

function currentPosition(options = {}) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      const error = new Error('Location is not supported on this device.');
      error.code = -1;
      reject(error);
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
      ...options,
    });
  });
}

function positionError(error) {
  const code = Number(error?.code);
  if (code === 1) return 'Location permission denied. Allow location access for this site, then try again.';
  if (code === 2) return 'Your location is unavailable right now. Please try again.';
  if (code === 3) return 'Getting your location timed out. Please try again.';
  return 'Could not get your location. Please enter your address manually.';
}

export default function useLiveLocation({ auto = false } = {}) {
  const [coords, setCoords] = useState(null);
  const [address, setAddress] = useState(null);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const detect = useCallback(async () => {
    setError('');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      const message = 'Location is not supported on this device. Please enter your address manually.';
      setStatus('unsupported');
      setError(message);
      return { location: null, address: null, error: message };
    }

    setStatus('locating');
    try {
      const position = await currentPosition();
      const location = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy,
      };
      if (mounted.current) {
        setCoords(location);
        setStatus('ready');
      }

      let resolvedAddress = null;
      try {
        const { data } = await api.get('/geo/reverse', {
          params: { lat: location.lat, lng: location.lng },
        });
        resolvedAddress = data.data || null;
      } catch {
        // The pin is still useful if reverse geocoding is unavailable.
      }
      if (mounted.current && resolvedAddress) setAddress(resolvedAddress);
      return { location, address: resolvedAddress, error: '' };
    } catch (err) {
      const message = positionError(err);
      if (mounted.current) {
        setStatus(Number(err?.code) === 1 ? 'denied' : 'error');
        setError(message);
      }
      return { location: null, address: null, error: message };
    }
  }, []);

  useEffect(() => {
    if (!auto) return undefined;
    let active = true;
    (async () => {
      let allowed = true;
      try {
        const permission = await navigator.permissions?.query?.({ name: 'geolocation' });
        if (permission?.state === 'denied') {
          allowed = false;
          if (active) {
            setStatus('denied');
            setError('Location permission is blocked. Allow location access in your browser settings, then tap "Use my current location".');
          }
        }
      } catch {
        // Permissions API is not available in every browser; try anyway.
      }
      // On Chrome this shows the permission prompt. Safari only allows the
      // prompt from a tap, so the visible location card remains the fallback.
      if (allowed && active) detect();
    })();
    return () => { active = false; };
  }, [auto, detect]);

  return {
    coords,
    address,
    status,
    error,
    detect,
    setCoords,
    setAddress,
    locating: status === 'locating',
  };
}
