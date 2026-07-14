import { NavLink } from "react-router-dom";

const links = [
  {
    to: "/today",
    label: "Today",
    icon: "💊",
  },
  {
    to: "/history",
    label: "History",
    icon: "📅",
  },
  {
    to: "/settings",
    label: "Settings",
    icon: "⚙️",
  },
];

export default function BottomNavigation() {
  return (
    <nav
      style={{
        display: "flex",
        justifyContent: "space-around",
        alignItems: "center",
        height: 72,
        borderTop: "1px solid #ececec",
        background: "#fff",
        position: "sticky",
        bottom: 0,
      }}
    >
      {links.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          style={({ isActive }) => ({
            textDecoration: "none",
            color: isActive ? "#007AFF" : "#888",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            fontSize: 14,
            fontWeight: isActive ? 600 : 400,
          })}
        >
          <span style={{ fontSize: 24 }}>{link.icon}</span>
          {link.label}
        </NavLink>
      ))}
    </nav>
  );
}