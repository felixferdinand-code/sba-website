import { computeCustomization } from '../lib/customization'
import { idr } from '../lib/format'

const GROUPS = ['Base Material', 'Finishing Material', 'Warna', 'Additional']

export default function ProductCustomizer({ config, value, onChange, showHeader = true }) {
  if (!config || !config.enabled) return null
  const input = { ...(config.defaults || {}), ...(value || {}) }
  const calc = computeCustomization(config, input)
  const invalid = !!calc?.errors?.length
  const setCustom = (key, val) => onChange({ ...input, [key]: val })

  return (
    <div className="customizer">
      {showHeader && (
        <div className="customizer-head">
          <h3>{config.title || 'Kustomisasi produk'}</h3>
          <p>{config.subtitle}</p>
        </div>
      )}

      <div className="customizer-dims">
        {['length', 'width'].map((dim) => {
          const meta = config.dimensions?.[dim] || {}
          return (
            <label className="field" key={dim}>
              <span>{meta.label || dim} ({meta.unit || 'm'})</span>
              <input
                type="number"
                min={meta.min}
                max={meta.max}
                step={meta.step || 0.1}
                value={input[dim] ?? ''}
                onChange={(e) => setCustom(dim, e.target.value)}
              />
            </label>
          )
        })}
        <div className="customizer-fixed">
          <span>{config.dimensions?.heightLabel || 'Tinggi (T)'}</span>
          <strong>{calc.height} m</strong>
          <small>tinggi tetap</small>
        </div>
      </div>

      {GROUPS.map((group) => {
        const entries = Object.entries(config.options || {}).filter(([, option]) => (option.group || 'Additional') === group)
        if (entries.length === 0) return null
        return (
          <div className="customizer-group" key={group}>
            <span className="customizer-group-title">{group}</span>
            {entries.map(([key, option]) => (
              <div className="customizer-options" key={key}>
                <span className="customizer-label">{option.label}</span>
                {option.type === 'text' ? (
                  <div className="customizer-text-option">
                    <input
                      type="text"
                      maxLength={option.maxLength || 120}
                      value={input[key] ?? option.defaultText ?? ''}
                      onChange={(e) => setCustom(key, e.target.value)}
                      placeholder={option.placeholder || 'Tulis pilihan…'}
                    />
                    {option.note && <small>{option.note}</small>}
                  </div>
                ) : (
                  <div className={`customizer-choice-grid ${(option.choices || []).length > 4 ? 'is-many' : ''}`}>
                    {(option.choices || []).map((choice) => {
                      const active = (input[key] ?? config.defaults?.[key]) === choice.id
                      return (
                        <button
                          type="button"
                          key={choice.id}
                          className={`customizer-choice ${active ? 'is-active' : ''}`}
                          onClick={() => setCustom(key, choice.id)}
                        >
                          <strong>{choice.label}</strong>
                          {choice.note && <small>{choice.note}</small>}
                          <b>
                            {choice.flatPrice > 0
                              ? `+${idr(choice.flatPrice)}`
                              : choice.pricePerM2 > 0
                                ? `+${idr(choice.pricePerM2)} / m²`
                                : 'Termasuk'}
                          </b>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      })}

      {config.materials?.length > 0 && (
        <div className="customizer-materials">
          <span className="customizer-label">Material &amp; komponen</span>
          {GROUPS.map((group) => {
            const mats = config.materials.filter((m) => (m.group || 'Base Material') === group)
            if (mats.length === 0) return null
            return (
              <div className="customizer-material-group" key={group}>
                <span className="customizer-group-title">{group}</span>
                <dl className="customizer-material-list">
                  {mats.map((mat, i) => (
                    <div key={i}>
                      <dt>{mat.label}</dt>
                      <dd>{mat.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )
          })}
        </div>
      )}

      {invalid ? (
        <div className="alert-error">{calc.errors.join(' ')}</div>
      ) : (
        <div className="customizer-breakdown">
          <div className="customizer-row"><span>Luas bangunan (P × L)</span><b>{calc.length} × {calc.width} = {calc.area.toLocaleString('id-ID')} m²</b></div>
          <div className="customizer-row">
            <span>Harga dasar</span>
            <b>{idr(calc.basePrice)}</b>
          </div>
          <div className="customizer-formula">{config.pricing?.baseFormula}</div>
          {calc.addCharges.map((a) => (
            <div className="customizer-row" key={a.key}>
              <span>
                Add charge {a.label}
                {a.flatPrice > 0
                  ? ' (flat per unit)'
                  : ` (${calc.area.toLocaleString('id-ID')} m² × ${idr(a.pricePerM2)}/m²)`}
              </span>
              <b>+{idr(a.addCharge)}</b>
            </div>
          ))}
          {calc.addCharges.length === 0 && (
            <div className="customizer-row is-muted"><span>Add charge opsi kustom</span><b>Rp 0</b></div>
          )}
          <div className="customizer-total">
            <span>Total harga kustomisasi / unit</span>
            <strong>{idr(calc.total)}</strong>
          </div>
        </div>
      )}

      {config.notes?.length > 0 && (
        <ul className="customizer-notes">
          {config.notes.map((note, i) => <li key={i}>{note}</li>)}
        </ul>
      )}
    </div>
  )
}
