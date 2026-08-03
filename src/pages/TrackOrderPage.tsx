import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Breadcrumbs } from '@/components/ui/Breadcrumbs'
import { Button } from '@/components/ui/Button'
import { findOrder } from '@/lib/orders'

export default function TrackOrderPage() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const order = findOrder(code)
    if (!order) {
      setError('No hay ningún pedido con ese código en este navegador.')
      return
    }
    navigate(`/pedido/${order.code}`)
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-16 md:px-8">
      <Breadcrumbs items={[{ label: 'Inicio', to: '/' }, { label: 'Seguimiento' }]} />

      <h1 className="display-lg mt-8">Seguir un pedido</h1>
      <p className="body-lg mt-4 text-ink-soft">
        Poné el código que aparece en el comprobante. Tiene la forma MRD seguida de seis
        caracteres.
      </p>

      <form onSubmit={submit} className="mt-10">
        <label htmlFor="codigo" className="block text-sm text-ink-soft">
          Código de pedido
        </label>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            id="codigo"
            value={code}
            onChange={(event) => {
              setCode(event.target.value)
              setError('')
            }}
            placeholder="MRD-XXXXXX"
            // `characters` y no el autocapitalizado por defecto: el código es en
            // mayúsculas y forzarlo evita el primer intento fallido en el celular.
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            aria-describedby={error ? 'codigo-error' : undefined}
            aria-invalid={Boolean(error)}
            className="tnum min-w-0 flex-1 rounded-[var(--radius-control)] border border-hairline bg-surface px-4 py-3 uppercase outline-none transition-colors duration-200 focus:border-hairline-strong"
          />
          <Button type="submit">Buscar</Button>
        </div>

        <p id="codigo-error" role="alert" className="mt-3 min-h-5 text-sm text-accent">
          {error}
        </p>
      </form>

      <div className="mt-12 rounded-[var(--radius-shell)] border border-hairline bg-surface p-6 text-sm text-ink-muted">
        <p>
          Los pedidos de esta tienda de demostración se guardan en el navegador con el que se
          hicieron. No van a aparecer en otro dispositivo, en otro navegador ni en una ventana privada.
        </p>
      </div>
    </div>
  )
}
