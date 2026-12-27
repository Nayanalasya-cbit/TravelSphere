import LoadState from "../LoadState";
import PhotoCredit from "../PhotoCredit";
import { useSharedData } from "../../hooks/useSharedData";
import { cityOf } from "../../utils/places";
import { MONTHS } from "../../utils/planner";

function PhotoWall({ photos, name }) {
  return (
    <ul className="photo-wall">
      {photos.map(({ title, thumbUrl, credit }) => (
        <li key={title}>
          <figure>
            <img
              src={thumbUrl}
              alt={title.replace(/^File:|\.\w+$/g, "") || `Photo of ${name}`}
              loading="lazy"
            />
            <figcaption className="hint"><PhotoCredit credit={credit} /></figcaption>
          </figure>
        </li>
      ))}
    </ul>
  );
}

function Gallery({ place, month }) {
  const city = cityOf(place);
  const monthName = month && MONTHS[month - 1];
  const everything = useSharedData("/api/photos/search", { destination: place });
  const inMonth = useSharedData(monthName && "/api/photos/search", {
    destination: `${city} ${monthName}`,
  });

  const seasonal = inMonth.data?.photos ?? [];
  const seen = new Set(seasonal.map(({ title }) => title));
  const others = (everything.data?.photos ?? []).filter(({ title }) => !seen.has(title));

  return (
    <div className="guide-gallery">
      {seasonal.length > 0 && (
        <section>
          <h2>{city} in {monthName}</h2>
          <PhotoWall photos={seasonal} name={city} />
        </section>
      )}
      {(others.length > 0 || seasonal.length === 0) && (
        <section>
          <h2>{city}{seasonal.length > 0 && " at any time"}</h2>
          <LoadState state={everything} loadingText={`Looking for photos of ${city}...`} />
          {everything.data && others.length === 0 && seasonal.length === 0 && (
            <p>No free photos of {city} yet.</p>
          )}
          <PhotoWall photos={others} name={city} />
        </section>
      )}
      <p className="hint">Free photos from Wikimedia Commons.</p>
    </div>
  );
}

export default Gallery;
