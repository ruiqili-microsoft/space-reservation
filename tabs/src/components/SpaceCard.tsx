import {
  Card,
  CardHeader,
  Text,
  Badge,
  Avatar,
  makeStyles,
  shorthands,
  tokens,
} from "@fluentui/react-components";
import {
  Location16Regular,
  People16Regular,
  Clock16Regular,
} from "@fluentui/react-icons";
import { Space, Reservation } from "../types";
import { generateSlots } from "../services/slots";
import { SlotButton } from "./SlotButton";

const useStyles = makeStyles({
  card: {
    backgroundColor: "#ffffff",
    ...shorthands.borderRadius("8px"),
    boxShadow: tokens.shadow4,
  },
  cardHeader: {
    padding: "16px 20px 12px 20px",
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  headerTop: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleGroup: {
    display: "flex",
    alignItems: "center",
    ...shorthands.gap("10px"),
  },
  spaceIcon: {
    width: "36px",
    height: "36px",
    borderRadius: "6px",
    backgroundColor: "#0078d4",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "18px",
    color: "#ffffff",
    flexShrink: 0,
  },
  meta: {
    display: "flex",
    alignItems: "center",
    ...shorthands.gap("16px"),
    marginTop: "8px",
    paddingLeft: "46px",
    fontSize: "12px",
    color: tokens.colorNeutralForeground3,
  },
  metaItem: {
    display: "flex",
    alignItems: "center",
    ...shorthands.gap("4px"),
  },
  slotGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))",
    ...shorthands.gap("8px"),
    padding: "16px 20px 20px 20px",
  },
});

const SPACE_ICONS: Record<string, string> = {
  "pingpong-room": "🏓",
  "game-room": "🎮",
  "nap-room": "😴",
};

interface Props {
  space: Space;
  reservations: Reservation[];
  selectedDate: string;
  onChanged: () => void;
}

export function SpaceCard({
  space,
  reservations,
  selectedDate,
  onChanged,
}: Props) {
  const styles = useStyles();
  const slots = generateSlots(space, reservations);
  const totalPeople = slots.reduce((sum, s) => sum + s.totalPeople, 0);
  const totalCapacity = slots.reduce((sum, s) => sum + s.capacity, 0);
  const icon = SPACE_ICONS[space.id] ?? "📍";

  return (
    <Card className={styles.card}>
      <div className={styles.cardHeader}>
        <div className={styles.headerTop}>
          <div className={styles.titleGroup}>
            <div className={styles.spaceIcon}>{icon}</div>
            <div>
              <Text weight="semibold" size={400}>
                {space.displayName}
              </Text>
            </div>
          </div>
          <Badge
            appearance="filled"
            color={totalPeople > totalCapacity * 0.7 ? "danger" : "informative"}
          >
            {totalPeople}/{totalCapacity} spots
          </Badge>
        </div>
        <div className={styles.meta}>
          <span className={styles.metaItem}>
            <Location16Regular /> {space.location}
          </span>
          <span className={styles.metaItem}>
            <Clock16Regular /> {space.slotDurationMin} min slots
          </span>
          <span className={styles.metaItem}>
            <People16Regular /> Max {space.maxCapacity ?? 4}/slot
          </span>
          <span className={styles.metaItem}>
            {space.openTime} – {space.closeTime}
          </span>
        </div>
      </div>
      <div className={styles.slotGrid}>
        {slots.map((slot) => (
          <SlotButton
            key={slot.startTime}
            slot={slot}
            spaceId={space.id}
            date={selectedDate}
            onChanged={onChanged}
          />
        ))}
      </div>
    </Card>
  );
}
