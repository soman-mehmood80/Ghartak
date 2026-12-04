import { STATUS_COLORS, STATUS_LABELS } from '../utils/format';

export default function StatusBadge({ status }) {
  const cls = STATUS_COLORS[status] || 'bg-gray-100 text-gray-700';
  return <span className={`badge ${cls}`}>{STATUS_LABELS[status] || status}</span>;
}
