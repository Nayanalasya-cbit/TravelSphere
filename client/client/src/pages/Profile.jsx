import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import api, { getErrorMessage } from "../api/client";
import { uploadImage, IMAGE_TYPES } from "../api/uploadImage";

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
      setNotice("Profile updated.");
    } catch (err) {
      setError(getErrorMessage(err, "Could not update your profile."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <Navbar />

      <div style={{ padding: "20px" }}>
        <h1>Profile</h1>

        {!user && !loadError && <p>Loading...</p>}

        {loadError && (
          <div className="form-error" role="alert">
            <p>{loadError}</p>
            <button onClick={() => window.location.reload()}>Try again</button>
          </div>
        )}

        {user && (
          <>
            {user.avatar && (
              <img
                src={user.avatar}
                alt="avatar"
                width="150"
                style={{
                  borderRadius: "50%",
                }}
              />
            )}

            {error && <div className="form-error" role="alert">{error}</div>}
            {notice && <div className="form-notice" role="status">{notice}</div>}

            <form onSubmit={updateProfile}>
              <br />

              <input
                type="text"
                aria-label="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />

              <br /><br />

              <input
                key={fileInputKey}
                type="file"
                aria-label="Profile photo"
                accept={IMAGE_TYPES}
                onChange={(e) => setAvatar(e.target.files[0] ?? null)}
              />

              <br /><br />

              <button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Update Profile"}
              </button>
            </form>

            <p>{user.email}</p>
          </>
        )}
      </div>
    </div>
  );
}

export default Profile;
