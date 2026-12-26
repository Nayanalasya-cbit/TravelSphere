import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/client";

// One request per question while the page is open. Only for data that is the same for
// every user, such as weather. Never use it for trips.
const requests = new Map();

const load = (key, path, bodyText) => {
  if (!requests.has(key)) {
    const request = bodyText ? api.post(path, JSON.parse(bodyText)) : api.get(path);
    requests.set(key, request);
    request.catch(() => requests.delete(key)); // so it can be tried again
  }
  return requests.get(key);
};

// Sends GET, or POST when there is a body. Without a path it does nothing.
// Returns { data, error, isLoading, retry }.
export function useSharedData(path, body) {
  const bodyText = body && JSON.stringify(body);
  const key = `${path} ${bodyText}`;
  const [result, setResult] = useState({});
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!path) return undefined;
    let ignore = false;

    load(key, path, bodyText)
      .then((res) => {
        if (!ignore) setResult({ key, data: res.data });
      })
      .catch((err) => {
        if (!ignore) setResult({ key, error: getErrorMessage(err, "Could not load this.") });
      });

    return () => {
      ignore = true;
    };
  }, [key, path, bodyText, attempt]);

  const { data, error } = result.key === key ? result : {};
  const retry = () => {
    setResult({});
    setAttempt((count) => count + 1);
  };

  return { data, error, isLoading: Boolean(path) && !data && !error, retry };
}
