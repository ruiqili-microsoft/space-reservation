import { useState } from "react";
import {
  Button,
  Tooltip,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Text,
  SpinButton,
  Avatar,
  makeStyles,
  shorthands,
  tokens,
} from "@fluentui/react-components";
import {
  Person16Regular,
  Dismiss16Regular,
  Add16Regular,
} from "@fluentui/react-icons";
import { TimeSlot } from "../types";
import { createReservation, deleteReservation } from "../services/api";
import { useUser } from "./UserContext";

const useStyles = makeStyles({
  slotBase: {
    minWidth: "0",
    width: "100%",
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    ...shorthands.padding("8px", "10px"),
    ...shorthands.borderRadius("6px"),
    textAlign: "left" as const,
    transition: "all 0.15s ease",
  },
  available: {
    backgroundColor: "#ffffff",
    border: `1px solid #e1e1e1`,
    ":hover": {
      backgroundColor: "#f0f6ff",
      border: `1px solid #0078d4`,
      boxShadow: tokens.shadow2,
    },
  },
  filling: {
    backgroundColor: "#fffcf0",
    border: `1px solid #f5d060`,
    ":hover": {
      backgroundColor: "#fff8e0",
      boxShadow: tokens.shadow2,
    },
  },
  full: {
    backgroundColor: "#f5f5f5",
    border: `1px solid #e1e1e1`,
    color: tokens.colorNeutralForeground3,
    cursor: "default",
  },
  mine: {
    backgroundColor: "#e8f4fd",
    border: `1px solid #0078d4`,
    ":hover": {
      backgroundColor: "#d4eaf7",
      boxShadow: tokens.shadow2,
    },
  },
  timeRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: "4px",
  },
  timeText: {
    fontWeight: 600,
    fontSize: "13px",
    color: tokens.colorNeutralForeground1,
  },
  capacityBadge: {
    fontSize: "11px",
    fontWeight: 500,
    ...shorthands.padding("1px", "6px"),
    ...shorthands.borderRadius("10px"),
    backgroundColor: "rgba(0,0,0,0.06)",
    color: tokens.colorNeutralForeground3,
  },
  capacityBadgeFull: {
    backgroundColor: "#fde7e9",
    color: "#c4314b",
  },
  nameList: {
    fontSize: "11px",
    color: tokens.colorNeutralForeground3,
    lineHeight: "16px",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap" as const,
  },
  myName: {
    color: "#0078d4",
    fontWeight: 600,
  },
  // Popover styles
  popover: {
    display: "flex",
    flexDirection: "column",
    ...shorthands.gap("12px"),
    ...shorthands.padding("16px"),
    minWidth: "220px",
  },
  popoverTitle: {
    fontWeight: 600,
    fontSize: "14px",
  },
  popoverRow: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    ...shorthands.gap("8px"),
  },
  popoverActions: {
    display: "flex",
    justifyContent: "flex-end",
    ...shorthands.gap("8px"),
    marginTop: "4px",
  },
});

interface Props {
  slot: TimeSlot;
  spaceId: string;
  date: string;
  onChanged: () => void;
}

export function SlotButton({ slot, spaceId, date, onChanged }: Props) {
  const styles = useStyles();
  const user = useUser();
  const [busy, setBusy] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [partySize, setPartySize] = useState(1);

  const totalPeople = slot.totalPeople;
  const spotsLeft = slot.capacity - totalPeople;
  const isFull = spotsLeft <= 0;
  const myReservation = slot.reservations.find(
    (r) => r.userEmail === user.email
  );
  const isMine = !!myReservation;
  const myParty = myReservation?.partySize ?? 0;

  const handleBook = async () => {
    if (busy) return;
    if (partySize > spotsLeft) {
      alert(`Only ${spotsLeft} spot(s) left.`);
      return;
    }
    setBusy(true);
    try {
      await createReservation({
        spaceId,
        date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        userName: user.name,
        userEmail: user.email,
        partySize,
      });
      setPopoverOpen(false);
      onChanged();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (busy || !myReservation) return;
    setBusy(true);
    try {
      await deleteReservation(date, myReservation.id);
      onChanged();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  };

  // Build name labels like "Zoe +3, Alice +1"
  const nameLabels = slot.reservations.map((r) => {
    const firstName = r.userName.split(" ")[0];
    const extra = (r.partySize || 1) - 1;
    return {
      label: extra > 0 ? `${firstName} +${extra}` : firstName,
      isMe: r.userEmail === user.email,
    };
  });

  const tooltipLines: string[] = [];
  if (isMine) tooltipLines.push(`Your booking (${myParty} people). Click to manage.`);
  slot.reservations.forEach((r) => {
    const extra = (r.partySize || 1) - 1;
    tooltipLines.push(
      extra > 0 ? `${r.userName} +${extra} guests` : r.userName
    );
  });
  if (!isMine && !isFull)
    tooltipLines.push(`${spotsLeft} spot(s) available — click to book`);
  if (isFull && !isMine) tooltipLines.push("Full — no spots available");

  const className = [
    styles.slotBase,
    isMine
      ? styles.mine
      : isFull
        ? styles.full
        : totalPeople > 0
          ? styles.filling
          : styles.available,
  ].join(" ");

  const capacityClass = [
    styles.capacityBadge,
    isFull ? styles.capacityBadgeFull : "",
  ].join(" ");

  const slotContent = (
    <Button
      className={className}
      size="small"
      disabled={isFull && !isMine}
      onClick={isMine ? handleCancel : undefined}
      appearance="subtle"
    >
      {busy ? (
        "..."
      ) : (
        <>
          <div className={styles.timeRow}>
            <span className={styles.timeText}>{slot.startTime}</span>
            <span className={capacityClass}>
              {totalPeople}/{slot.capacity}
            </span>
          </div>
          {nameLabels.length > 0 && (
            <div className={styles.nameList}>
              {nameLabels.map((n, i) => (
                <span key={i}>
                  {i > 0 && ", "}
                  <span className={n.isMe ? styles.myName : undefined}>
                    {n.label}
                  </span>
                </span>
              ))}
            </div>
          )}
        </>
      )}
    </Button>
  );

  // If user already booked — just render with cancel-on-click (no popover)
  if (isMine || isFull) {
    return (
      <Tooltip
        content={tooltipLines.join("\n")}
        relationship="label"
      >
        {slotContent}
      </Tooltip>
    );
  }

  // Available — show booking popover with party size
  return (
    <Popover
      open={popoverOpen}
      onOpenChange={(_, data) => {
        setPopoverOpen(data.open);
        if (data.open) setPartySize(1);
      }}
    >
      <PopoverTrigger>
        <Tooltip content={tooltipLines.join("\n")} relationship="label">
          {slotContent}
        </Tooltip>
      </PopoverTrigger>
      <PopoverSurface>
        <div className={styles.popover}>
          <Text className={styles.popoverTitle}>
            Book {slot.startTime} – {slot.endTime}
          </Text>
          <div className={styles.popoverRow}>
            <Text size={200}>
              <Person16Regular /> How many people?
            </Text>
            <SpinButton
              value={partySize}
              min={1}
              max={spotsLeft}
              onChange={(_, data) =>
                setPartySize(data.value ?? 1)
              }
              style={{ width: 80 }}
            />
          </div>
          <Text size={200} style={{ color: tokens.colorNeutralForeground3 }}>
            {spotsLeft} spot{spotsLeft !== 1 ? "s" : ""} available
            {partySize > 1 && ` · Booking as ${user.name.split(" ")[0]} +${partySize - 1}`}
          </Text>
          <div className={styles.popoverActions}>
            <Button
              appearance="secondary"
              size="small"
              onClick={() => setPopoverOpen(false)}
            >
              Cancel
            </Button>
            <Button
              appearance="primary"
              size="small"
              disabled={busy || partySize < 1 || partySize > spotsLeft}
              onClick={handleBook}
            >
              {busy ? "Booking..." : "Book"}
            </Button>
          </div>
        </div>
      </PopoverSurface>
    </Popover>
  );
}
