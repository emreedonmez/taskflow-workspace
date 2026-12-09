import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import {
  Circle,
  CircleCheck,
  CircleDot,
  CircleMinus,
  Clock3,
  Folder,
  X,
  AlertCircle,
  ArrowDown,
  Equal,
  ArrowUp,
  ChevronsUp,
  Inbox,
  ChevronDown,
} from 'lucide-react';
import { fullName } from '../domain/selectors.js';
import { useWorkspace } from '../context/Workspace.jsx';

export function IconButton({ icon: Icon, label, children, className = '', ...props }) {
  return (
    <button
      type="button"
      className={'icon-button ' + className}
      aria-label={label}
      title={label}
      {...props}
    >
      <Icon size={17} aria-hidden="true" />
      {children}
    </button>
  );
}

const stateIcons = {
  pending: Circle,
  in_progress: CircleDot,
  completed: CircleCheck,
  active: CircleDot,
  archived: CircleMinus,
  planned: Clock3,
  inactive: CircleMinus,
};
const priorityIcons = { low: ArrowDown, medium: Equal, high: ArrowUp, urgent: ChevronsUp };

export function Badge({ value, priority = false }) {
  const { t } = useWorkspace();
  const Icon = (priority ? priorityIcons : stateIcons)[value];
  return (
    <span className={'badge badge-' + value}>
      <Icon size={14} aria-hidden="true" />
      {t(value)}
    </span>
  );
}

export function Avatar({ person, showName = false }) {
  const { t, language } = useWorkspace();
  if (!person) return <span className="muted">{t('unassigned')}</span>;
  const name = fullName(person);
  const initials = [person.firstName, person.lastName]
    .map((part) => Array.from(part)[0])
    .join('')
    .toLocaleUpperCase(language);
  const color = [...name].reduce((sum, char) => sum + char.codePointAt(0), 0) % 5;
  return (
    <span className="person">
      <span
        className={'avatar avatar-' + color}
        aria-hidden={showName || undefined}
        role={showName ? undefined : 'img'}
        aria-label={showName ? undefined : name}
        title={name}
      >
        {initials}
      </span>
      {showName && <span>{name}</span>}
    </span>
  );
}

export function ProjectLabel({ project }) {
  const { t } = useWorkspace();
  return project ? (
    <span className="project-label">
      <Folder
        size={15}
        className={'project-color color-' + (project.color ?? 'stone')}
        aria-hidden="true"
      />
      <span>{project.name}</span>
    </span>
  ) : (
    <span className="muted">{t('noProject')}</span>
  );
}

export function Progress({ value, label }) {
  return (
    <span className="progress">
      <progress max="100" value={value} aria-label={label}>
        {value}%
      </progress>
      <span className="mono">{value}%</span>
    </span>
  );
}

export function Empty({ title, description, action, icon: Icon = Inbox }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Icon size={20} aria-hidden="true" />
      </span>
      <p className="empty-title">{title}</p>
      {description && <p className="muted">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorMessage({ children }) {
  return (
    children && (
      <p className="form-error" role="alert">
        <AlertCircle size={16} aria-hidden="true" />
        {children}
      </p>
    )
  );
}

export function Select({ children, className = '', ...props }) {
  return (
    <span className={'select-wrap ' + className}>
      <select {...props}>{children}</select>
      <ChevronDown size={13} aria-hidden="true" />
    </span>
  );
}

export function Field({
  name,
  value,
  onChange,
  errors,
  type = 'text',
  limit,
  required,
  options,
  first,
}) {
  const { t } = useWorkspace();
  const id = useId();
  const error = errors[name];
  const invalid = Boolean(error);
  const props = {
    id,
    name,
    value: value ?? '',
    'aria-required': required,
    'aria-invalid': invalid || undefined,
    'aria-describedby': invalid ? id + '-error' : undefined,
    'data-initial-focus': first || undefined,
    onChange: (event) =>
      onChange(name, type === 'date' || options ? event.target.value || null : event.target.value),
  };
  if (type === 'checkbox') {
    return (
      <label className="checkbox-field" htmlFor={id}>
        <input
          id={id}
          name={name}
          type="checkbox"
          checked={value}
          onChange={(event) => onChange(name, event.target.checked)}
        />
        {t(name)}
      </label>
    );
  }
  return (
    <div className={'field field-' + name}>
      <label htmlFor={id}>
        {t(name)}
        {required && (
          <span aria-hidden="true" className="required">
            {' '}
            *
          </span>
        )}
      </label>
      {options ? (
        <Select {...props}>
          {options.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </Select>
      ) : type === 'textarea' ? (
        <textarea {...props} rows={4} maxLength={limit} />
      ) : (
        <input {...props} type={type} maxLength={limit} autoComplete="off" />
      )}
      {invalid && (
        <span className="field-error" id={id + '-error'}>
          {t(error)}
        </span>
      )}
    </div>
  );
}

export function Modal({ title, onClose, children, variant = '', step = title, returnFocus }) {
  const { t } = useWorkspace();
  const dialog = useRef(null);
  const titleId = useId();
  useLayoutEffect(() => {
    const element = dialog.current;
    const invoker = document.activeElement;
    const requested = returnFocus?.current;
    if (!element.open) element.showModal();
    return () => {
      if (element.open) element.close();
      const fallback = document.getElementById('content');
      (requested?.isConnected
        ? requested
        : invoker?.isConnected && invoker !== document.body
          ? invoker
          : fallback
      )?.focus({ preventScroll: true });
    };
  }, [returnFocus]);

  useEffect(() => {
    const first =
      dialog.current?.querySelector('[data-initial-focus]') ??
      dialog.current?.querySelector('.modal-close');
    first?.focus({ preventScroll: true });
  }, [step]);

  return (
    <dialog
      ref={dialog}
      className={'modal ' + variant}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="modal-content">
        <header className="modal-header">
          <h2 id={titleId}>{title}</h2>
          <IconButton icon={X} label={t('close')} className="modal-close" onClick={onClose} />
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function ConfirmBody({ text, error, onCancel, onConfirm, label, destructive = true }) {
  const { t } = useWorkspace();
  return (
    <div className="confirmation">
      <p>{text}</p>
      <ErrorMessage>{error && t(error)}</ErrorMessage>
      <footer className="modal-actions">
        <button className="button" type="button" data-initial-focus onClick={onCancel}>
          {t('cancel')}
        </button>
        <button
          className={'button ' + (destructive ? 'danger' : 'primary')}
          type="button"
          onClick={onConfirm}
        >
          {label ?? t('confirm')}
        </button>
      </footer>
    </div>
  );
}

export function PageHeading({ title, description, actions, eyebrow }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="heading-actions">{actions}</div>}
    </div>
  );
}
