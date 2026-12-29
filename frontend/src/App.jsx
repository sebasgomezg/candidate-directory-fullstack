import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CircleAlert, CircleCheck, ContactRound, LoaderCircle, Plus, UserRound, UserRoundPlus, UsersRound,
} from 'lucide-react';
import { CandidateList } from './components/CandidateList.jsx';
import { addCandidate, CandidateApiError, getCandidates } from './services/candidates.js';

export function App() {
  const [candidates, setCandidates] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const saving = useRef(false);

  const loadCandidates = useCallback(({ signal, afterSave = false } = {}) => {
    return getCandidates(signal)
      .then((items) => {
        if (!signal?.aborted) setCandidates(items);
      })
      .catch(() => {
        if (!signal?.aborted) {
          setListError(afterSave
            ? 'El candidato se guardó, pero no se pudo actualizar la lista.'
            : 'No se pudo consultar el directorio. Comprueba tu conexión e inténtalo de nuevo.');
        }
      })
      .finally(() => {
        if (!signal?.aborted) setIsLoading(false);
      });
  }, []);

  function refreshCandidates(options) {
    setIsLoading(true);
    setListError('');
    return loadCandidates(options);
  }

  useEffect(() => {
    const controller = new AbortController();
    void loadCandidates({ signal: controller.signal });
    return () => controller.abort();
  }, [loadCandidates]);

  async function handleSubmit(event) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || saving.current || isLoading) return;

    saving.current = true;
    setIsSaving(true);
    setFormError('');
    setNotice('');

    try {
      await addCandidate(trimmedName);
      setName('');
      setNotice(`${trimmedName} se agregó al directorio.`);
      await refreshCandidates({ afterSave: true });
    } catch (error) {
      if (error instanceof CandidateApiError) {
        setFormError(error.message);
      } else {
        setFormError('No se pudo confirmar el registro. Revisa la lista antes de volver a enviar el nombre.');
        await refreshCandidates();
      }
    } finally {
      saving.current = false;
      setIsSaving(false);
    }
  }

  function handleNameChange(event) {
    setName(event.target.value);
    setFormError('');
    setNotice('');
  }

  const count = candidates?.length;

  return (
    <>
      <header className="topbar">
        <div className="container brand">
          <span className="brand-icon"><ContactRound size={22} aria-hidden="true" /></span>
          <span>Directorio</span>
        </div>
      </header>

      <main className="container">
        <section className="hero" aria-labelledby="page-title">
          <div className="hero-content">
            <h1 id="page-title">Directorio de candidatos</h1>
            <p>Consulta y agrega candidatos en un solo lugar.</p>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-outer" />
            <div className="orbit orbit-inner" />
            <div className="art-card art-card-back"><UsersRound size={32} /></div>
            <div className="art-card art-card-front">
              <span className="art-avatar"><UserRound size={30} /></span>
              <span className="art-line" />
              <span className="art-line art-line-short" />
            </div>
            <div className="art-add"><Plus size={21} /></div>
          </div>
        </section>

        <div className="dashboard">
          <CandidateList
            candidates={candidates}
            count={count}
            error={listError}
            isLoading={isLoading}
            isSaving={isSaving}
            onRetry={() => refreshCandidates()}
          />

          <section className="panel add-panel" aria-labelledby="add-title">
            <span className="panel-icon"><UserRoundPlus size={23} aria-hidden="true" /></span>
            <h2 id="add-title">Nuevo candidato</h2>
            <form onSubmit={handleSubmit}>
              <label htmlFor="candidate-name">Nombre del candidato</label>
              <input
                id="candidate-name"
                value={name}
                onChange={handleNameChange}
                placeholder="Ej. Sebastián"
                autoComplete="off"
                required
                readOnly={isSaving}
                aria-describedby={formError ? 'form-error' : undefined}
              />
              <button className="primary-button" disabled={isSaving || isLoading || !name.trim()}>
                {isSaving
                  ? <LoaderCircle className="spinner" size={19} aria-hidden="true" />
                  : <Plus size={19} aria-hidden="true" />}
                {isSaving ? 'Agregando…' : 'Agregar'}
              </button>
              {formError && (
                <p className="feedback error" id="form-error" role="alert">
                  <CircleAlert size={19} aria-hidden="true" />{formError}
                </p>
              )}
              <div role="status">
                {notice && (
                  <p className="feedback success"><CircleCheck size={19} aria-hidden="true" />{notice}</p>
                )}
              </div>
            </form>
          </section>
        </div>
      </main>
    </>
  );
}
