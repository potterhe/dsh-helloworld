/**
 * Web half of the hello plugin: the row configuration page on the Plugins
 * page. It edits the volatile `prefix` field of the `hello` entry and writes
 * it through the Plugins page's configuration form, so the change applies to
 * both tools live without a plugin restart.
 *
 * Plain browser module: no build step, no Harness Client package value
 * imports. React comes from the browser module table.
 */
window.__ModuleLoader__.load({
  id: '@potterhe/dsh-helloworld',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Locale namespace of this client half. */
    const NS = 'helloworld'
    /** The `plugins.row.config` key the Plugins page dispatches for the `hello` row. */
    const ROW_KEY = '@potterhe/dsh-helloworld#hello'

    const zh = {
      'prefix.title': '问候前缀',
      'prefix.description': '带 name 问候时使用，最多 10 个字符；留空时使用 Hello。',
      'save': '保存',
      'saving': '保存中…',
      'unavailable': '配置不可用。',
      'readOnly': '当前部署不接受写入。',
      'saveFailed': '保存失败，请稍后重试。',
    }
    const en = {
      'prefix.title': 'Greeting prefix',
      'prefix.description': 'Used when greeting by name, up to 10 characters; blank falls back to Hello.',
      'save': 'Save',
      'saving': 'Saving…',
      'unavailable': 'Configuration is unavailable.',
      'readOnly': 'This deployment does not accept writes.',
      'saveFailed': 'Saving failed. Try again later.',
    }

    const labelStyle = {
      display: 'block',
      color: 'var(--dsw-alias-label-primary)',
      fontSize: '13px',
      fontWeight: 500,
      lineHeight: '20px',
      marginBottom: '6px',
    }
    const inputStyle = {
      boxSizing: 'border-box',
      width: '100%',
      maxWidth: '320px',
      height: '32px',
      padding: '0 10px',
      color: 'var(--dsw-alias-label-primary)',
      background: 'var(--dsw-alias-bg-layer-3)',
      border: '0.5px solid var(--dsw-alias-border-l4)',
      borderRadius: 'var(--dsw-radius-md)',
      font: 'inherit',
    }
    const hintStyle = {
      maxWidth: '520px',
      margin: '6px 0 0',
      color: 'var(--dsw-alias-label-secondary)',
      fontSize: '12px',
      lineHeight: '18px',
    }
    const errorStyle = {
      margin: '6px 0 0',
      color: 'var(--dsw-alias-state-error-primary)',
      fontSize: '12px',
      lineHeight: '18px',
    }
    const actionsStyle = { marginTop: '10px' }
    const buttonStyle = {
      height: '28px',
      padding: '0 12px',
      color: 'var(--dsw-alias-label-primary-foreground)',
      background: 'var(--dsw-alias-button-primary-fill)',
      border: '0',
      borderRadius: 'var(--dsw-radius-sm)',
      font: 'inherit',
      cursor: 'pointer',
    }
    const disabledStyle = { opacity: 0.5, cursor: 'default' }

    const acceptedPrefix = (form) => {
      const value = form.state.value
      return value !== undefined && typeof value.prefix === 'string' ? value.prefix : ''
    }

    /**
     * Render the row's configuration page.
     * @param props - the Plugins page view and the Host-owned configuration form.
     * @returns the summary line, the form, or an unavailable notice.
     */
    function PrefixForm(props) {
      const { t, view, form } = props
      const id = React.useId()
      const [draft, setDraft] = React.useState('')
      const [dirty, setDirty] = React.useState(false)
      const [saving, setSaving] = React.useState(false)
      const [failed, setFailed] = React.useState(false)
      const accepted = form === undefined ? '' : acceptedPrefix(form)

      React.useEffect(() => {
        if (!dirty) setDraft(accepted)
      }, [accepted, dirty])

      if (view === 'summary') return t('prefix.title')
      if (form === undefined) return h('p', { style: hintStyle }, t('unavailable'))

      const writable = form.state.writable
      const disabled = !writable || saving || form.state.status !== 'ready'
      const save = () => {
        setSaving(true)
        setFailed(false)
        const value = draft.trim()
        const op = value === '' ? { op: 'unset', path: ['prefix'] } : { op: 'set', path: ['prefix'], value }
        Promise.resolve(form.mutate([op], form.state.revision))
          .then(ok => {
            if (ok) setDirty(false)
            else setFailed(true)
          })
          .catch(() => { setFailed(true) })
          .then(() => { setSaving(false) })
      }

      return h('div', null,
        h('label', { htmlFor: id, style: labelStyle }, t('prefix.title')),
        h('input', {
          id,
          type: 'text',
          value: draft,
          maxLength: 10,
          placeholder: 'Hello',
          disabled,
          style: { ...inputStyle, ...(disabled ? disabledStyle : {}) },
          'aria-describedby': `${id}-hint`,
          onChange: (event) => {
            setDraft(event.target.value)
            setDirty(true)
            setFailed(false)
          },
        }),
        h('p', { id: `${id}-hint`, style: hintStyle }, t('prefix.description')),
        !writable ? h('p', { style: hintStyle }, t('readOnly')) : null,
        failed ? h('p', { role: 'alert', style: errorStyle }, t('saveFailed')) : null,
        h('div', { style: actionsStyle },
          h('button', {
            type: 'button',
            disabled: disabled || !dirty,
            style: { ...buttonStyle, ...(disabled || !dirty ? disabledStyle : {}) },
            onClick: save,
          }, saving ? t('saving') : t('save')),
        ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'helloworld: dictionaries')
        ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
          name: 'plugins.row.config',
          key: ROW_KEY,
          locale: NS,
        }, PrefixForm))
      },
    }
  },
})
