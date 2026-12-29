import { CircleAlert, LoaderCircle, RefreshCw, UsersRound } from 'lucide-react';

function initials(name) {
  return name.split(/\s+/u).slice(0, 2).map((word) => [...word][0]).join('').toLocaleUpperCase('es');
}

export function CandidateList({ candidates, count, error, isLoading, isSaving, onRetry }) {
  return (
    <section className="panel list-panel" aria-labelledby="list-title">
      <div className="list-heading">
        <div className="list-heading-title">
          <span className="panel-icon"><UsersRound size={23} aria-hidden="true" /></span>
          <h2 id="list-title">Candidatos</h2>
        </div>
        {count !== undefined && (
          <span className="count" role="status">{count} {count === 1 ? 'candidato' : 'candidatos'}</span>
        )}
      </div>

      <div className="list-body">
        {error && (
          <div className="list-error">
            <p className="feedback error" role="alert">
              <CircleAlert size={19} aria-hidden="true" />{error}
            </p>
            <button className="retry-button" type="button" onClick={onRetry} disabled={isSaving || isLoading}>
              <RefreshCw size={16} aria-hidden="true" /> Reintentar
            </button>
          </div>
        )}
        {isLoading && (
          <p className="list-state" role="status">
            <LoaderCircle className="spinner" size={20} aria-hidden="true" />
            {candidates ? 'Actualizando lista…' : 'Cargando candidatos…'}
          </p>
        )}
        {!isLoading && !error && count === 0 && (
          <div className="empty-state">
            <UsersRound size={28} aria-hidden="true" />
            <p>Aún no hay candidatos.</p>
            <span>Agrega el primero con el formulario.</span>
          </div>
        )}
        {count > 0 && (
          <ul className="candidate-list" aria-label="Nombres de candidatos">
            {candidates.map((candidate) => (
              <li key={candidate.id}>
                <span className="avatar" aria-hidden="true">{initials(candidate.name)}</span>
                <span className="candidate-name">{candidate.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
