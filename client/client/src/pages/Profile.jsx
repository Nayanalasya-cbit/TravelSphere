import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import api, { getErrorMessage } from "../api/client";
import { uploadImage, IMAGE_TYPES } from "../api/uploadImage";
import "./Trips.css";

function Profile() {
  const [user, setUser] = useState(null);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0); // new key = empty file input
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let ignore = false;

    api
      .get("/api/users/profile")
      .then((res) => {
        if (ignore) return;
        setUser(res.data);
        setName(res.data.name);
      })
      .catch((err) => {
        if (!ignore) setLoadError(getErrorMessage(err, "Could not load your profile."));
      });

    return () => {
      ignore = true;
    };
  }, []);

  const updateProfile = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);

    try {
      const changes = { name };
      if (avatar) changes.avatar = await uploadImage(avatar);

      const res = await api.put("/api/users/profile", changes);

      setUser(res.data);
      setName(res.data.name);
      setAvatar(null);
      setFileInputKey((key) => key + 1);
      setNotice("Profile saved.");
    } catch (err) {
      setError(getErrorMessage(err, "Could not save your profile."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <title>Profile | TravelSphere</title>
      <Navbar />

      <main className="page">
        <div className="page-header">
          <h1>Profile</h1>
        </div>

        {!user && !loadError && <p>Loading your profile...</p>}

        {loadError && (
          <div className="message error" role="alert">
            <p>{loadError}</p>
            <button className="button" onClick={() => window.location.reload()}>Try again</button>
          </div>
        )}

        {user && (
          <form className="profile" onSubmit={updateProfile}>
            {user.avatar ? (
              <img src={user.avatar} alt="Your profile" className="avatar" />
            ) : (
              <div className="avatar initial" aria-hidden="true">
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}

            {error && <div className="message error" role="alert">{error}</div>}
            {notice && <div className="message" role="status">{notice}</div>}

            <label className="field">
              Name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                maxLength={80}
                required
              />
            </label>

            <label className="field">
              Email
              <input type="email" value={user.email} disabled />
            </label>

            <label className="field">
              New photo
              <input
                key={fileInputKey}
                type="file"
                accept={IMAGE_TYPES}
                onChange={(e) => setAvatar(e.target.files[0] ?? null)}
              />
            </label>

            <div className="button-row">
              <button type="submit" className="button" disabled={saving}>
                {saving ? "Saving..." : "Save profile"}
              </button>
              <Link to="/forgot-password" className="button secondary">Change password</Link>
            </div>
          </form>
        )}
      </main>
    </>
  );
}

export default Profile;
