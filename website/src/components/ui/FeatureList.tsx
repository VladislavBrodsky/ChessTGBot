import { Card } from "./Card";
import { type IconName } from "@/icons";
import { DuotoneIcon } from "./DuotoneIcon";
import { MetaLine } from "./MetaLine";

export function FeatureList({ items }: { items: { icon: IconName; title: string; body: string; status?: string }[] }) {
  return (
    <Card className="feature-list">
      <ul>{items.map((item, index) => (
        <li key={item.title}>
          <DuotoneIcon name={item.icon} tone={index === 0 ? "accent" : "neutral"} size="sm" />
          <div className="feature-list-content">
            <h3>{item.title}</h3>
            {item.status && <MetaLine className="feature-list-status" items={item.status} />}
            <p>{item.body}</p>
          </div>
        </li>
      ))}</ul>
    </Card>
  );
}
