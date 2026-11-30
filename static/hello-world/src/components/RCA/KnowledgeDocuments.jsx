import React from "react";

function KnowledgeDocuments({ documents }) {
  return (
    <section className="rca-section">

      <h4>Retrieved Knowledge</h4>

      {documents.length > 0 ? (

        documents.map((doc) => (
          <div
            className="rca-document"
            key={doc.id}
          >

            <strong>{doc.title}</strong>

            <span>
              Confluence · {doc.spaceKey}
            </span>

          </div>
        ))

      ) : (

        <p>No Confluence documents retrieved.</p>

      )}

    </section>
  );
}

export default KnowledgeDocuments;