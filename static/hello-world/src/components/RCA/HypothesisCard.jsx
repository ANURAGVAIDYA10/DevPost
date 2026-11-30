import React from "react";

function HypothesisCard({ item, index }) {
  const supportingEvidence = item.supportingEvidence || [];
  const missingEvidence = item.missingEvidence || [];

  return (
    <div className="rca-hypothesis-card">

      <div className="rca-hypothesis-header">

        <h4>
          {index + 1}. {item.title}
        </h4>

        <span className="hypothesis-status">
          {item.classification}
        </span>

      </div>

      <div className="rca-evidence">

        <strong>Supporting Evidence</strong>

        {supportingEvidence.length > 0 ? (

          <ul>
            {supportingEvidence.map(
              (evidence, evidenceIndex) => (
                <li key={evidenceIndex}>

                  <strong>
                    {evidence.source}:
                  </strong>{" "}

                  {evidence.reference} — {evidence.detail}

                </li>
              )
            )}
          </ul>

        ) : (

          <p>No supporting evidence.</p>

        )}

      </div>

      <div className="rca-missing">

        <strong>Missing Evidence</strong>

        {missingEvidence.length > 0 ? (

          <ul>
            {missingEvidence.map((missing, index) => (
              <li key={index}>{missing}</li>
            ))}
          </ul>

        ) : (

          <p>None specified.</p>

        )}

      </div>

      <div className="rca-next-action">

        <strong>Recommended Next Action</strong>

        <p>{item.nextAction}</p>

      </div>

    </div>
  );
}

export default HypothesisCard;