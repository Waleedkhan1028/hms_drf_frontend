import { useState, useEffect } from 'react';

export default function Autocomplete({ options, placeholder, value, onChange, getDisplayValue, getSearchStrings }) {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const selectedOption = options.find(opt => opt.id === value);
    if (selectedOption) {
      setSearch(getDisplayValue(selectedOption));
    } else {
      setSearch('');
    }
  }, [value, options]);

  const filtered = options.filter(opt => {
    const term = search.toLowerCase();
    if (!term) return true;
    if (value && opt.id === value && search === getDisplayValue(opt)) return true;
    return getSearchStrings(opt).some(str => str?.toLowerCase().includes(term));
  });

  return (
    <div style={{ position: 'relative' }}>
      <input
        type="text"
        placeholder={placeholder}
        value={search}
        onChange={e => {
          setSearch(e.target.value);
          setIsOpen(true);
          const match = options.find(opt => getDisplayValue(opt) === e.target.value);
          if (match) {
            onChange(match.id);
          } else {
            onChange('');
          }
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => {
          setTimeout(() => {
            setIsOpen(false);
            const selected = options.find(opt => opt.id === value);
            if (selected) {
              setSearch(getDisplayValue(selected));
            } else {
              setSearch('');
            }
          }, 200);
        }}
        style={{ width: '100%' }}
        className="form-control"
      />
      {isOpen && filtered.length > 0 && (
        <ul style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          backgroundColor: 'var(--surface, #ffffff)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius, 8px)',
          boxShadow: 'var(--shadow-md, 0 4px 16px rgba(0,0,0,0.10))',
          maxHeight: '200px',
          overflowY: 'auto',
          zIndex: 1000,
          margin: '4px 0 0 0',
          padding: '4px 0',
          listStyle: 'none'
        }}>
          {filtered.map(opt => (
            <li
              key={opt.id}
              onMouseDown={() => {
                onChange(opt.id);
                setSearch(getDisplayValue(opt));
                setIsOpen(false);
              }}
              style={{
                padding: '8px 12px',
                cursor: 'pointer',
                fontSize: '0.875rem',
                borderBottom: '1px solid var(--bg)',
                transition: 'background-color var(--transition), color var(--transition)',
              }}
              className="autocomplete-item"
            >
              {getDisplayValue(opt)}
            </li>
          ))}
        </ul>
      )}
      {isOpen && filtered.length === 0 && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          backgroundColor: 'var(--surface, #ffffff)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius, 8px)',
          boxShadow: 'var(--shadow-md, 0 4px 16px rgba(0,0,0,0.10))',
          padding: '8px 12px',
          fontSize: '0.875rem',
          color: 'var(--text-muted)',
          zIndex: 1000,
          margin: '4px 0 0 0'
        }}>
          No results found
        </div>
      )}
    </div>
  );
}
