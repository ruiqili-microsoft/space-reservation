import { useState, useEffect, useCallback } from "react";
import {
  Text,
  Button,
  Toolbar,
  ToolbarButton,
  ToolbarDivider,
  Avatar,
  Tooltip,
  Divider,
  tokens,
  makeStyles,
  shorthands,
  Spinner,
  MessageBar,
  MessageBarBody,
  Badge,
} from "@fluentui/react-components";
import {
  Share16Regular,
  CalendarLtr24Regular,
  ArrowLeft16Regular,
  ArrowRight16Regular,
  NavigationFilled,
  PersonFilled,
} from "@fluentui/react-icons";
import { Space, Reservation } from "./types";
import { fetchSpaces, fetchReservations } from "./services/api";
import { toDateString } from "./services/slots";
import { SpaceCard } from "./components/SpaceCard";
import { UserContext, UserInfo } from "./components/UserContext";

const useStyles = makeStyles({
  // ── Top nav bar (Microsoft 365 style) ──
  navBar: {
    display: "flex",
    alignItems: "center",
    height: "48px",
    backgroundColor: "#0078d4",
    paddingLeft: "16px",
    paddingRight: "16px",
    ...shorthands.gap("12px"),
  },
  navLogo: {
    display: "flex",
    alignItems: "center",
    ...shorthands.gap("10px"),
  },
  navTitle: {
    color: "#ffffff",
    fontWeight: 600,
    fontSize: "14px",
    letterSpacing: "0.2px",
  },
  navSpacer: { flexGrow: 1 },
  navUser: {
    display: "flex",
    alignItems: "center",
    ...shorthands.gap("8px"),
    color: "rgba(255,255,255,0.9)",
    fontSize: "13px",
  },
  navUserName: {
    "@media (max-width: 480px)": {
      display: "none",
    },
  },

  // ── Command bar ──
  commandBar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#ffffff",
    paddingLeft: "24px",
    paddingRight: "24px",
    paddingTop: "8px",
    paddingBottom: "8px",
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    flexWrap: "wrap",
    ...shorthands.gap("8px"),
    "@media (max-width: 600px)": {
      paddingLeft: "12px",
      paddingRight: "12px",
      justifyContent: "center",
    },
  },
  dateNav: {
    display: "flex",
    alignItems: "center",
    ...shorthands.gap("4px"),
  },
  dateLabel: {
    minWidth: "180px",
    textAlign: "center" as const,
    fontWeight: 600,
    fontSize: "14px",
    "@media (max-width: 480px)": {
      minWidth: "unset",
      fontSize: "13px",
    },
  },
  commandRight: {
    display: "flex",
    alignItems: "center",
    ...shorthands.gap("4px"),
    "@media (max-width: 480px)": {
      display: "none",
    },
  },

  // ── Legend strip ──
  legendBar: {
    display: "flex",
    alignItems: "center",
    ...shorthands.gap("20px"),
    backgroundColor: "#ffffff",
    paddingLeft: "24px",
    paddingRight: "24px",
    paddingTop: "6px",
    paddingBottom: "6px",
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
    fontSize: "12px",
    color: tokens.colorNeutralForeground3,
    flexWrap: "wrap",
    "@media (max-width: 480px)": {
      ...shorthands.gap("10px"),
      paddingLeft: "12px",
      paddingRight: "12px",
    },
  },
  legendItem: {
    display: "flex",
    alignItems: "center",
    ...shorthands.gap("5px"),
  },
  legendDot: {
    width: "10px",
    height: "10px",
    borderRadius: "2px",
    display: "inline-block",
  },

  // ── Main content ──
  content: {
    padding: "24px",
    maxWidth: "1200px",
    margin: "0 auto",
    width: "100%",
    boxSizing: "border-box",
    "@media (max-width: 600px)": {
      padding: "12px",
    },
  },
  grid: {
    display: "flex",
    flexDirection: "column",
    ...shorthands.gap("20px"),
  },
  spinnerWrap: {
    display: "flex",
    justifyContent: "center",
    paddingTop: "80px",
  },
});

function formatDateHeading(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function shiftDate(dateStr: string, days: number): string {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + days);
  return toDateString(d);
}

export default function App() {
  const styles = useStyles();
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [selectedDate, setSelectedDate] = useState(toDateString(new Date()));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<UserInfo>({
    name: "Guest",
    email: "guest@example.com",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, r] = await Promise.all([
        fetchSpaces(),
        fetchReservations(selectedDate),
      ]);
      setSpaces(s);
      setReservations(r);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    (async () => {
      // Try Teams SDK first (when running inside Teams)
      try {
        const { app } = await import("@microsoft/teams-js");
        await app.initialize();
        const ctx = await app.getContext();
        if (ctx.user) {
          setUser({
            name: ctx.user.displayName ?? ctx.user.userPrincipalName ?? "User",
            email: ctx.user.userPrincipalName ?? "",
          });
          return;
        }
      } catch {
        // Not in Teams — fall through
      }

      // Try SWA built-in auth (/.auth/me)
      try {
        const res = await fetch("/.auth/me");
        if (res.ok) {
          const data = await res.json();
          const principal = data?.clientPrincipal;
          if (principal) {
            setUser({
              name: principal.userDetails ?? principal.userId ?? "User",
              email: principal.userDetails ?? "",
            });
            return;
          }
        }
      } catch {
        // SWA auth not available (local dev)
      }

      // Fallback for local development
      const name = localStorage.getItem("sr_user_name");
      const email = localStorage.getItem("sr_user_email");
      if (name && email) {
        setUser({ name, email });
      } else {
        const n = prompt("Enter your name:", "Guest") ?? "Guest";
        const e =
          prompt("Enter your email:", "guest@example.com") ??
          "guest@example.com";
        localStorage.setItem("sr_user_name", n);
        localStorage.setItem("sr_user_email", e);
        setUser({ name: n, email: e });
      }
    })();
  }, []);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      alert("Link copied! Share it in Teams or email.");
    });
  };

  const isToday = selectedDate === toDateString(new Date());
  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <UserContext.Provider value={user}>
      {/* ── Microsoft 365 Nav Bar ── */}
      <div className={styles.navBar}>
        <div className={styles.navLogo}>
          <CalendarLtr24Regular style={{ color: "#fff" }} />
          <span className={styles.navTitle}>Space Reservation</span>
        </div>
        <div className={styles.navSpacer} />
        <div className={styles.navUser}>
          <span>{user.name}</span>
          <Avatar
            name={user.name}
            initials={initials}
            size={28}
            color="platinum"
          />
        </div>
      </div>

      {/* ── Command Bar ── */}
      <div className={styles.commandBar}>
        <div className={styles.dateNav}>
          <Button
            appearance="subtle"
            size="small"
            onClick={() => setSelectedDate(toDateString(new Date()))}
            disabled={isToday}
          >
            Today
          </Button>
          <ToolbarDivider />
          <Tooltip content="Previous day" relationship="label">
            <Button
              appearance="subtle"
              icon={<ArrowLeft16Regular />}
              size="small"
              onClick={() => setSelectedDate(shiftDate(selectedDate, -1))}
            />
          </Tooltip>
          <Text className={styles.dateLabel}>
            {formatDateHeading(selectedDate)}
          </Text>
          <Tooltip content="Next day" relationship="label">
            <Button
              appearance="subtle"
              icon={<ArrowRight16Regular />}
              size="small"
              onClick={() => setSelectedDate(shiftDate(selectedDate, 1))}
            />
          </Tooltip>
        </div>
        <div className={styles.commandRight}>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            style={{
              border: "1px solid #d1d1d1",
              borderRadius: "4px",
              padding: "4px 8px",
              fontSize: "13px",
              fontFamily: "inherit",
            }}
          />
          <ToolbarDivider />
          <Tooltip content="Copy link to share" relationship="label">
            <Button
              appearance="subtle"
              icon={<Share16Regular />}
              size="small"
              onClick={handleShare}
            >
              Share
            </Button>
          </Tooltip>
        </div>
      </div>

      {/* ── Legend ── */}
      <div className={styles.legendBar}>
        <span className={styles.legendItem}>
          <span
            className={styles.legendDot}
            style={{ background: "#fff", border: "1px solid #d1d1d1" }}
          />
          Available
        </span>
        <span className={styles.legendItem}>
          <span
            className={styles.legendDot}
            style={{ background: "#fff1cc" }}
          />
          Filling up
        </span>
        <span className={styles.legendItem}>
          <span
            className={styles.legendDot}
            style={{ background: "#0078d4" }}
          />
          Your booking
        </span>
        <span className={styles.legendItem}>
          <span
            className={styles.legendDot}
            style={{ background: "#e1e1e1" }}
          />
          Full (4/4)
        </span>
      </div>

      {/* ── Content ── */}
      <div className={styles.content}>
        {error && (
          <MessageBar intent="error" style={{ marginBottom: 16 }}>
            <MessageBarBody>{error}</MessageBarBody>
          </MessageBar>
        )}

        {loading ? (
          <div className={styles.spinnerWrap}>
            <Spinner size="large" label="Loading reservations..." />
          </div>
        ) : (
          <div className={styles.grid}>
            {spaces.map((space) => (
              <SpaceCard
                key={space.id}
                space={space}
                reservations={reservations.filter(
                  (r) => r.spaceId === space.id
                )}
                selectedDate={selectedDate}
                onChanged={loadData}
              />
            ))}
          </div>
        )}
      </div>
    </UserContext.Provider>
  );
}
