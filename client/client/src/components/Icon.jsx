// Simple line icons on a 24 x 24 grid.
const PATHS = {
  route: "M6 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4M18 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4M8 6h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h7",
  compass: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M15.5 8.5l-2 5-5 2 2-5z",
  wallet: "M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 7a2 2 0 0 1 2-2h10v2M16 13.5h.01",
  scales: "M12 4v16M7 20h10M5 7h14M5 7l-2.5 6h5zM19 7l-2.5 6h5z",
  calendar: "M5 6h14v14H5zM5 10h14M9 3v4M15 3v4M9 14h2M13 14h2",
  guide: "M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5zM12 6v13",
  pin: "M12 21c-4-5-6-8-6-11a6 6 0 1 1 12 0c0 3-2 6-6 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4",
  rain: "M12 4a8 8 0 0 1 8 8H4a8 8 0 0 1 8-8zM12 12v6a2 2 0 0 0 4 0M12 2v2",
  layers: "M9 4L4 7l2 4 2-1v10h8V10l2 1 2-4-5-3c-1 2-5 2-6 0zM12 9v11",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5",
  shoes: "M3 8v9h18v-2c0-2-2-3-5-3.5L11 8 9 10H6L3 8M9 10l1 2M12 9.5l1 2",
  modest: "M8 3h8l1 5-2 3 3 10H6l3-10-2-3zM9 11h6",
  bag: "M7 8h10a2 2 0 0 1 2 2v10H5V10a2 2 0 0 1 2-2zM9 8V5a3 3 0 0 1 6 0v3M8 14h8",
  other: "M4 12l5 5L20 6",
  greeting: "M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5",
  tipping: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M9 9h6M9 12h6M9 9c4 0 4 5 0 5l4 3",
  transport: "M5 4h14v13H5zM5 11h14M8 17v3M16 17v3M8 14h.01M16 14h.01",
  eating: "M7 3v7M5 3v4a2 2 0 0 0 4 0V3M7 10v11M17 3c-2 1-3 4-3 7h3zM17 3v18",
  sacred: "M12 2v3M5 11c0-4 3-6 7-6s7 2 7 6zM6 11v9M18 11v9M3 20h18M10 20v-4a2 2 0 0 1 4 0v4",
  plug: "M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4",
  phone: "M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z",
  sim: "M7 3h7l4 4v14H6V4zM9 11h6v6H9zM12 11v6",
  plane: "M3 13l7-2V5a2 2 0 0 1 4 0v6l7 2v2l-7-1v4l2 2v1l-4-1-4 1v-1l2-2v-4l-7 1z",
  photos: "M8 4h12v12H8zM4 8v12h12M8 13l3.5-3.5 3 3L17 10l3 3",
};

function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

export default Icon;
