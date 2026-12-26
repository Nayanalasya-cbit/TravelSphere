import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import ConfirmDialog from "../components/ConfirmDialog";
import ItineraryView from "../components/ItineraryView";
import MapPanel from "../components/MapPanel";
import TripGallery from "../components/TripGallery";
import TripSpending from "../components/TripSpending";
import Navbar from "../components/Navbar";
import api, { getErrorMessage } from "../api/client";
import { useTrip } from "../hooks/useTrip";
import { getAttractions } from "../utils/attractions";
import { formatMoney, totalCost } from "../utils/itinerary";
import "./Trips.css";

function TripDetails() {
  const { id } = useParams();
  const { trip, error } = useTrip(id);
  const navigate = useNavigate();

  const [isConfirming, setIsConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Links such as /trips/1#scrapbook can only scroll once the trip has loaded.
  const { hash, state } = useLocation();
  const isLoaded = Boolean(trip);
  useEffect(() => {
    if (isLoaded && hash) document.querySelector(hash)?.scrollIntoView();
  }, [isLoaded, hash]);

  const deleteTrip = async () => {
    setDeleteError("");
    setDeleting(true);

    try {
      await api.delete(`/api/trips/${id}`);
      navigate("/trips", { state: { notice: `"${trip.title}" was deleted.` } });
    } catch (err) {
      setDeleteError(getErrorMessage(err, "Could not delete the trip."));
      setDeleting(false);
      setIsConfirming(false);
    }
  };

  const attractions = trip && !trip.itinerary ? getAttractions(trip.destination) : [];

  return (
    <>
      <title>{`${trip?.title ?? "Trip"} | TravelSphere`}</title>
      <Navbar />

      <main className="page">
        <Link to="/trips" className="back-link">All trips</Link>

        {!trip && !error && <p>Loading this trip...</p>}
        {error && <div className="message error" role="alert">{error}</div>}

        {trip && (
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
                      Photo:{" "}
                      <a href={trip.imageCredit.pageUrl} target="_blank" rel="noreferrer">
                        {trip.imageCredit.author}
                      </a>
                      ,{" "}
                      {trip.imageCredit.licenseUrl ? (
                        <a href={trip.imageCredit.licenseUrl} target="_blank" rel="noreferrer">
                          {trip.imageCredit.license}
                        </a>
                      ) : (
                        trip.imageCredit.license
                      )}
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
                <Link to={`/trips/${id}/edit`} className="button">Edit trip</Link>
                <a
                  className="button secondary"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trip.destination)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open in Google Maps
                </a>
                <Link
                  to={`/guide?place=${encodeURIComponent(trip.destination)}`}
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
                  <ItineraryView itinerary={trip.itinerary} currency={trip.currency} />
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

            {/* The scrapbook comes first: spending grows when it loads, which would break
                the scroll to #scrapbook. */}
            <TripGallery key={trip._id} tripId={trip._id} initialPhotos={trip.photos ?? []} />
            <TripSpending
              key={`spending-${trip._id}`}
              tripId={trip._id}
              budget={trip.budget}
              currency={trip.currency ?? "INR"}
              initialMembers={trip.members ?? []}
            />
          </>
        )}
      </main>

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

export default TripDetails;
