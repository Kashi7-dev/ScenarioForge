import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: number;
  description: string;
  icon: LucideIcon;
}

export default function StatCard({
  label,
  value,
  description,
  icon: Icon,
}: StatCardProps) {
  return (
    <article className="admin-stat-card">
      <div className="admin-stat-top">
        <span>{label}</span>

        <div className="admin-stat-icon">
          <Icon size={21} />
        </div>
      </div>

      <strong className="admin-stat-value">{value}</strong>

      <span className="admin-stat-description">{description}</span>
    </article>
  );
}
