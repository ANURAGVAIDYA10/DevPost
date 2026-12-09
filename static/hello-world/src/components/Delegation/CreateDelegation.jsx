
import React, { useState } from "react";
import DelegateeSearch from "./DelegateeSearch";

function CreateDelegation({ onCancel, onSubmit, saving = false }) {
  const [selectedUser, setSelectedUser] = useState(null);
  const [allProjects, setAllProjects] = useState(true);

  const [formData, setFormData] = useState({
    startDate: "",
    endDate: "",
    projectKeys: "",
    reason: "",
    instructions: "",
  });

  const [errors, setErrors] = useState({});

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  };

  const validateForm = () => {
    const newErrors = {};
    const today = new Date().toLocaleDateString("en-CA");

    if (!selectedUser) {
      newErrors.delegatee = "Please select a delegatee.";
    } else if (!selectedUser.emailAddress) {
      newErrors.delegatee =
        "This Jira user's email is hidden. Select a user with a visible email address.";
    }

    if (!formData.startDate) {
      newErrors.startDate = "Start date is required.";
    }

    if (!formData.endDate) {
      newErrors.endDate = "End date is required.";
    }

    if (formData.startDate && formData.startDate < today) {
      newErrors.startDate = "Start date cannot be in the past.";
    }

    if (
      formData.startDate &&
      formData.endDate &&
      formData.endDate < formData.startDate
    ) {
      newErrors.endDate = "End date must be on or after the start date.";
    }

    const projectKeys = formData.projectKeys
      .split(",")
      .map((key) => key.trim())
      .filter(Boolean);

    if (!allProjects && projectKeys.length === 0) {
      newErrors.projectKeys =
        "Enter at least one Jira project key.";
    }

    if (!formData.reason.trim()) {
      newErrors.reason = "Please provide a reason.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!validateForm()) return;

    const request = {
      delegateeAccountId: selectedUser.accountId,
      delegateeEmail: selectedUser.emailAddress,
      delegateeDisplayName: selectedUser.displayName,
      startDate: formData.startDate,
      endDate: formData.endDate,

      projectKeys: allProjects
        ? ["ALL"]
        : [
            ...new Set(
              formData.projectKeys
                .split(",")
                .map((key) => key.trim().toUpperCase())
                .filter(Boolean)
            ),
          ],

      reason: formData.reason.trim(),
      instructions: formData.instructions.trim(),
    };

    onSubmit?.(request);
  };

  return (
    <div className="create-delegation">
      <div className="delegation-form-header">
        <div>
          <h2>Create Delegation Request</h2>
          <p>
            Select a colleague and transfer responsibilities
            during your planned absence.
          </p>
        </div>

        <button
          type="button"
          className="delegation-secondary-btn"
          onClick={onCancel}
          disabled={saving}
        >
          Cancel
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="delegation-form-grid">

          {/* DELEGATEE */}
          <div className="delegation-field full-width">
            <DelegateeSearch
              selectedUser={selectedUser}
              onSelect={(user) => {
                setSelectedUser(user);

                setErrors((previous) => ({
                  ...previous,
                  delegatee: "",
                }));
              }}
            />

            {errors.delegatee && (
              <small>{errors.delegatee}</small>
            )}
          </div>

          {/* START DATE */}
          <div className="delegation-field">
            <label>Start Date *</label>

            <input
              type="date"
              name="startDate"
              value={formData.startDate}
              onChange={handleChange}
              disabled={saving}
            />

            {errors.startDate && (
              <small>{errors.startDate}</small>
            )}
          </div>

          {/* END DATE */}
          <div className="delegation-field">
            <label>End Date *</label>

            <input
              type="date"
              name="endDate"
              value={formData.endDate}
              onChange={handleChange}
              disabled={saving}
            />

            {errors.endDate && (
              <small>{errors.endDate}</small>
            )}
          </div>

          {/* PROJECT COVERAGE */}
          <div className="delegation-field full-width">
            <label>Project Coverage *</label>

            <label className="all-projects-option">
              <input
                type="checkbox"
                checked={allProjects}
                disabled={saving}
                onChange={(event) => {
                  setAllProjects(event.target.checked);

                  setErrors((previous) => ({
                    ...previous,
                    projectKeys: "",
                  }));
                }}
              />

              <span>
                <strong>All Jira Projects</strong>

                <small>
                  Automatically apply this delegation
                  to every Jira project.
                </small>
              </span>
            </label>

            {!allProjects && (
              <>
                <label>Specific Project Keys *</label>

                <input
                  type="text"
                  name="projectKeys"
                  value={formData.projectKeys}
                  onChange={handleChange}
                  placeholder="e.g. DEV, HR, ITSM"
                  disabled={saving}
                />

                {errors.projectKeys && (
                  <small>{errors.projectKeys}</small>
                )}
              </>
            )}
          </div>

          {/* REASON */}
          <div className="delegation-field full-width">
            <label>Reason for Delegation *</label>

            <textarea
              name="reason"
              value={formData.reason}
              onChange={handleChange}
              placeholder="Explain why delegation is required..."
              rows={3}
              disabled={saving}
            />

            {errors.reason && (
              <small>{errors.reason}</small>
            )}
          </div>

          {/* INSTRUCTIONS */}
          <div className="delegation-field full-width">
            <label>Handover Instructions</label>

            <textarea
              name="instructions"
              value={formData.instructions}
              onChange={handleChange}
              placeholder="Add important tasks, priorities and instructions..."
              rows={4}
              disabled={saving}
            />
          </div>
        </div>

        {/* FORM ACTIONS */}
        <div className="delegation-form-actions">
          <button
            type="button"
            className="delegation-secondary-btn"
            onClick={onCancel}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="delegation-primary-btn"
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : "Submit Delegation Request"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default CreateDelegation;
