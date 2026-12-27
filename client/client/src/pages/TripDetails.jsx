import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import ConfirmDialog from "../components/ConfirmDialog";
import ItineraryView from "../components/ItineraryView";
import MapPanel from "../components/MapPanel";
import Navbar from "../components/Navbar";
import PhotoCredit from "../components/PhotoCredit";
import PhotoViewer from "../components/PhotoViewer";
import RouteLinks from "../components/RouteLinks";
import SubPlaces from "../components/SubPlaces";
import TripGallery from "../components/TripGallery";
import TripSpending from "../components/TripSpending";
import api, { getErrorMessage } from "../api/client";
import { useTrip } from "../hooks/useTrip";
import { getAttractions } from "../utils/attractions";
import { guidePath } from "../utils/guide";
import { formatMoney, totalCost } from "../utils/itinerary";
import "./Trips.css";

const setVisited = (itinerary, dayIndex, stopIndex, visited) => ({
  days: itinerary.days.map((day, i) =>
    i === dayIndex
      ? {
          ...day,
          stops: day.stops.map((stop, j) => (j === stopIndex ? { ...stop, visited } : stop)),
        }
      : day
  ),
});

function TripContent({ trip }) {
  const navigate = useNavigate();
  const { hash, state } = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const showsPlaces = searchParams.get("view") === "places";

  // These change on this page without loading the trip again.
  const [itinerary, setItinerary] = useState(trip.itinerary);
  const [photos, setPhotos] = useState(trip.photos ?? []);

  const [savingStop, setSavingStop] = useState(null);
  const [visitError, setVisitError] = useState("");
  const [openPhotoId, setOpenPhotoId] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Links such as /trips/1#scrapbook can only scroll once the trip is on the page.
  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView();
  }, [hash]);

  const toggleVisited = async (dayIndex, stopIndex) => {
    const { name, visited } = itinerary.days[dayIndex].stops[stopIndex];
    const change = { dayIndex, stopIndex, name, visited: !visited };
    setVisitError("");
    setSavingStop(`${dayIndex}-${stopIndex}`);

    try {
      await api.patch(`/api/trips/${trip._id}/visited`, change);
      setItinerary((current) => setVisited(current, dayIndex, stopIndex, !visited));
    } catch (err) {
      setVisitError(getErrorMessage(err, "Could not save this."));
    } finally {
      setSavingStop(null);
    }
  };

  const addPhoto = (photo) => setPhotos((current) => [...current, photo]);
  const openIndex = photos.findIndex(({ _id }) => _id === openPhotoId);

  const deleteTrip = async () => {
    setDeleteError("");
    setDeleting(true);

    try {
      await api.delete(`/api/trips/${trip._id}`);
      navigate("/trips", { state: { notice: `"${trip.title}" was deleted.` } });
    } catch (err) {
      setDeleteError(getErrorMessage(err, "Could not delete the trip."));
      setDeleting(false);
      setIsConfirming(false);
    }
  };

  const attractions = trip.itinerary ? [] : getAttractions(trip.destination);
  const stopCount = (itinerary?.days ?? []).reduce((sum, day) => sum + day.stops.length, 0);

  return (
    <>
      <header className={trip.image ? "trip-header with-photo" : "trip-header"}>
        <div className="sign">
          <div className="sign-inner">
            <h1>{trip.title}</h1>
            <p className="trip-place">{trip.destination}</p>
            <p>{trip.description}</p>
          </div>
        </div>
        {trip.image && (
          <figure>
            <img src={trip.image} alt="" />
            {trip.imageCredit && (
              <figcaption className="hint">
                <PhotoCredit credit={trip.imageCredit} />
              </figcaption>
            )}
          </figure>
        )}
      </header>

      {state?.notice && (
        <div className="message warning page-message" role="status">{state.notice}</div>
      )}
      {deleteError && <div className="message error page-message" role="alert">{deleteError}</div>}

      <div className="trip-bar">
        <dl className="trip-facts">
          <div>
            <dt>Length</dt>
            <dd>
              {trip.days ? `${trip.days} ${trip.days === 1 ? "day" : "days"}` : "Not set"}
            </dd>
          </div>
          <div>
            <dt>Budget</dt>
            <dd>
              {trip.budget == null ? "Not set" : formatMoney(trip.budget, trip.currency)}
            </dd>
          </div>
          {trip.itinerary && (
            <div>
              <dt>Planned stops cost about</dt>
              <dd>{formatMoney(totalCost(trip.itinerary), trip.currency)}</dd>
            </div>
          )}
        </dl>

        <div className="button-row">
          <Link to={`/trips/${trip._id}/edit`} className="button">Edit trip</Link>
          <RouteLinks itinerary={trip.itinerary} destination={trip.destination} />
          <Link
            to={guidePath(trip.destination, "overview", { trip: trip._id })}
            className="button secondary"
          >
            Weather and local guide
          </Link>
          <button
            type="button"
            className="text-button danger"
            onClick={() => setIsConfirming(true)}
          >
            Delete trip
          </button>
        </div>
      </div>

      {trip.itinerary ? (
        <div className="plan-layout">
          <div className="plan-main">
            <div className="chips" role="group" aria-label="View">
              <button
                type="button"
                className="chip"
                aria-pressed={!showsPlaces}
                onClick={() => setSearchParams({}, { replace: true })}
              >
                Day plan
              </button>
              <button
                type="button"
                className="chip"
                aria-pressed={showsPlaces}
                onClick={() => setSearchParams({ view: "places" }, { replace: true })}
              >
                Places ({stopCount})
              </button>
            </div>
            {visitError && <p className="message error" role="alert">{visitError}</p>}

            {showsPlaces ? (
              <SubPlaces
                trip={trip}
                itinerary={itinerary}
                photos={photos}
                savingStop={savingStop}
                onToggleVisited={toggleVisited}
                onOpenPhoto={setOpenPhotoId}
                onUploaded={addPhoto}
              />
            ) : (
              <ItineraryView
                itinerary={itinerary}
                currency={trip.currency}
                destination={trip.destination}
              />
            )}
            <p className="hint">
              Costs are estimates. Unless a stop says otherwise, they are for one traveller, without
              hotels or getting there. Times are rough and start at 9 AM.
            </p>
          </div>
          <MapPanel itinerary={trip.itinerary} />
        </div>
      ) : (
        <section className="plan-main">
          <h2>No itinerary yet</h2>
          <p>Edit this trip to get a day-by-day plan.</p>
          {attractions.length > 0 && (
            <p className="muted">Popular in {trip.destination}: {attractions.join(", ")}.</p>
          )}
        </section>
      )}

      {(trip.packing?.length > 0 || trip.savedDishes?.length > 0) && (
        <section className="trip-notes" aria-labelledby="notes-title">
          <h2 id="notes-title">From your guide</h2>
          {trip.packing?.length > 0 && (
            <p>
              Packed {trip.packing.filter(({ packed }) => packed).length} of {trip.packing.length}.{" "}
              <Link to={guidePath(trip.destination, "overview", { trip: trip._id })}>
                Open the checklist
              </Link>
            </p>
          )}
          {trip.savedDishes?.length > 0 && (
            <>
              <p>Dishes to try:</p>
              <ul>
                {trip.savedDishes.map(({ name, price }) => (
                  <li key={name}>
                    {name}
                    {price && <span className="muted">, {price}</span>}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {/* The scrapbook comes first: spending grows when it loads, which would break
          the scroll to #scrapbook. */}
      <TripGallery
        tripId={trip._id}
        photos={photos}
        onOpen={setOpenPhotoId}
        onUploaded={addPhoto}
      />
      <TripSpending
        tripId={trip._id}
        budget={trip.budget}
        currency={trip.currency ?? "INR"}
        initialMembers={trip.members ?? []}
      />

      {openIndex >= 0 && (
        <PhotoViewer
          key={openPhotoId}
          tripId={trip._id}
          photo={photos[openIndex]}
          position={openIndex + 1}
          total={photos.length}
          onStep={(change) =>
            setOpenPhotoId(photos[(openIndex + change + photos.length) % photos.length]._id)
          }
          onSaved={(saved) =>
            setPhotos((current) => current.map((photo) => (photo._id === saved._id ? saved : photo)))
          }
          onDeleted={(id) => {
            setPhotos((current) => current.filter((photo) => photo._id !== id));
            setOpenPhotoId(null);
          }}
          onClose={() => setOpenPhotoId(null)}
        />
      )}

      {isConfirming && (
        <ConfirmDialog
          title={`Delete "${trip.title}"?`}
          confirmLabel={deleting ? "Deleting..." : "Delete trip"}
          isBusy={deleting}
          onConfirm={deleteTrip}
          onCancel={() => setIsConfirming(false)}
        >
          <p>The trip, its itinerary and its photos will be gone for good.</p>
        </ConfirmDialog>
      )}
    </>
  );
}

function TripDetails() {
  const { id } = useParams();
  const { trip, error } = useTrip(id);

  return (
    <>
      <title>{`${trip?.title ?? "Trip"} | TravelSphere`}</title>
      <Navbar />

      <main className="page">
        <Link to="/trips" className="back-link">All trips</Link>

        {!trip && !error && <p>Loading this trip...</p>}
        {error && <div className="message error" role="alert">{error}</div>}
        {trip && <TripContent key={trip._id} trip={trip} />}
      </main>
    </>
  );
}

export default TripDetails;
