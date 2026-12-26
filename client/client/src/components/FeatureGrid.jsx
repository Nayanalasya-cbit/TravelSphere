import { Link } from "react-router-dom";
import Icon from "./Icon";
import "./FeatureGrid.css";

// scrapbookPath: the newest trip's photos, or the trip form when there is no trip yet.
function FeatureGrid({ scrapbookPath = "/trips/new" }) {
  const features = [
    {
      to: "/trips/new",
      icon: "route",
      title: "Plan day by day and track spending",
      text: "Get a daily route with every place checked on the map, then log and split what you spend.",
      isMain: true,
    },
    {
      to: "/explore?mode=budget",
      icon: "compass",
      title: "Find trips for my budget",
      text: "Enter your budget to see where you can travel.",
    },
    {
      to: "/explore?mode=place",
      icon: "wallet",
      title: "What will it cost?",
      text: "Pick a place and find out how much you need.",
    },
    {
      to: "/explore?mode=both",
      icon: "scales",
      title: "Is my budget enough?",
      text: "Check your dream trip and get cheaper options.",
    },
    {
      to: "/explore?mode=duration",
      icon: "calendar",
      title: "How long can I stay?",
      text: "See how many days your budget comfortably covers.",
    },
    {
      to: "/guide",
      icon: "guide",
      title: "Pack, eat and speak",
      text: "Best time to go, packing, local dishes and useful phrases.",
    },
    {
      to: scrapbookPath,
      icon: "photos",
      title: "Trip scrapbook",
      text: "Upload many photos at once and add captions.",
    },
  ];

  return (
    <ul className="features">
      {features.map(({ to, icon, title, text, isMain }) => (
        <li key={title} className={isMain ? "main-feature" : undefined}>
          <Link to={to}>
            <Icon name={icon} />
            <span>
              <strong>{title}</strong>
              <span>{text}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default FeatureGrid;
