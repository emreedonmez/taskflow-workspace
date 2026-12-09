import { Link } from 'react-router-dom';
import { ArrowRight, Pencil, Plus } from 'lucide-react';
import { useWorkspace } from '../context/Workspace.jsx';
import { useOverlay } from '../context/Overlay.jsx';
import { employeeTasks, fullName, summarize } from '../domain/selectors.js';
import { Avatar, Badge, Empty, IconButton, PageHeading } from '../components/ui.jsx';

export default function Team() {
  const { data, t, today, locked } = useWorkspace();
  const open = useOverlay();
  return (
    <>
      <PageHeading
        title={t('team')}
        description={t('teamIntro')}
        actions={
          <button
            type="button"
            className="button"
            disabled={locked}
            onClick={() => open({ type: 'employee' })}
          >
            <Plus size={17} aria-hidden="true" />
            {t('newEmployee')}
          </button>
        }
      />
      <p className="collection-count mono muted">
        {t('employeeCount', { n: data.employees.length })}
      </p>
      {data.employees.length ? (
        <div className="team-grid">
          {data.employees.map((person) => {
            const counts = summarize(employeeTasks(data.tasks, person.id), today);
            return (
              <article className="panel team-card" key={person.id}>
                <header className="team-card-top">
                  <Avatar person={person} />
                  <div>
                    <h2>{fullName(person)}</h2>
                    <p className="muted">{person.jobTitle || t('unset')}</p>
                  </div>
                  <IconButton
                    icon={Pencil}
                    label={t('edit') + ' ' + fullName(person)}
                    disabled={locked}
                    onClick={() => open({ type: 'employee', id: person.id })}
                  />
                </header>
                <div className="team-meta">
                  <span>{person.department || t('unset')}</span>
                  <Badge value={person.isActive ? 'active' : 'inactive'} />
                </div>
                <p className="team-email muted">{person.email}</p>
                <dl className="team-counts">
                  {[
                    ['assignedTotal', counts.total],
                    ...['pending', 'in_progress', 'completed', 'overdue'].map((key) => [
                      key,
                      counts[key],
                    ]),
                  ].map(([key, value]) => (
                    <div key={key}>
                      <dt>{t(key)}</dt>
                      <dd className="mono">{value}</dd>
                    </div>
                  ))}
                </dl>
                <Link className="text-link" to={'/tasks?assigneeId=' + person.id}>
                  {t('viewTasks')}
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="panel">
          <Empty title={t('noEmployees')} />
        </div>
      )}
    </>
  );
}
