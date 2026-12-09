
import React, { useEffect, useState } from "react";
import { searchDelegatees } from "../../delegation-services/delegateeService";

function DelegateeSearch({ selectedUser, onSelect }) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    if (selectedUser) {
      setQuery(selectedUser.emailAddress || selectedUser.displayName);
    }
  }, [selectedUser]);

  useEffect(() => {
    if (query.trim().length < 3) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        setError("");

        const users = await searchDelegatees(query.trim());

        setSuggestions(users);
        setShowSuggestions(true);
      } catch (err) {
        setError(err.message || "Unable to search users.");
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [query]);

  function handleChange(event) {
    const value = event.target.value;

    setQuery(value);
    setSuggestions([]);
    setShowSuggestions(true);
    setError("");

    if (selectedUser) {
      onSelect(null);
    }
  }

  function handleSelect(user) {
    onSelect(user);
    setQuery(user.emailAddress || user.displayName);
    setSuggestions([]);
    setShowSuggestions(false);
  }

  return (
    <div className="delegatee-search">
      <label>Delegatee Email *</label>

      <input
        type="text"
        value={query}
        onChange={handleChange}
        onFocus={() => setShowSuggestions(true)}
        placeholder="Enter delegatee email or name"
        autoComplete="off"
      />

      {loading && (
        <div className="delegatee-search-message">
          Searching Jira users...
        </div>
      )}

      {error && (
        <div className="delegatee-search-error">{error}</div>
      )}

      {showSuggestions && suggestions.length > 0 && (
        <div className="delegatee-suggestions">
          {suggestions.map((user) => (
            <button
              type="button"
              key={user.accountId}
              className="delegatee-suggestion"
              onClick={() => handleSelect(user)}
            >
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" />
              ) : (
                <span className="delegatee-avatar">
                  {user.displayName?.charAt(0)?.toUpperCase() || "U"}
                </span>
              )}

              <span className="delegatee-user-details">
                <strong>{user.displayName}</strong>
                <small>
                  {user.emailAddress || "Email hidden by Jira privacy settings"}
                </small>
              </span>
            </button>
          ))}
        </div>
      )}

      {showSuggestions &&
        query.trim().length >= 3 &&
        !loading &&
        !error &&
        suggestions.length === 0 && (
          <div className="delegatee-search-message">
            No matching Jira users found.
          </div>
        )}

      {selectedUser && (
        <div className="delegatee-selected">
          Selected: {selectedUser.displayName}
        </div>
      )}
    </div>
  );
}

export default DelegateeSearch;
