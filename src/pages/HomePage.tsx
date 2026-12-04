import { Link } from 'react-router-dom'
import { CATEGORY_IDS, CATEGORY_LABELS } from '../types/category'

export function HomePage() {
  return (
    <div className="flex flex-col gap-10">
      <section className="rounded-2xl bg-ink px-6 py-12 text-center text-white md:py-16">
        <p className="text-sm font-semibold uppercase tracking-widest text-brand-400">El Vestuario Deportes</p>
        <h1 className="mt-3 text-3xl font-extrabold md:text-5xl">Ropa deportiva para entrenar y competir</h1>
        <p className="mx-auto mt-4 max-w-xl text-neutral-300">
          Remeras, buzos, calzado y accesorios para tu próximo entrenamiento.
        </p>
        <Link
          to="/products"
          className="mt-8 inline-block rounded-md bg-brand-500 px-6 py-3 font-semibold text-ink hover:bg-brand-400"
        >
          Ver productos
        </Link>
      </section>

      <section aria-labelledby="home-categories">
        <h2 id="home-categories" className="text-xl font-bold">
          Categorías
        </h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-5">
          {CATEGORY_IDS.map((id) => (
            <li key={id}>
              <Link
                to={`/products?category=${id}`}
                className="block rounded-lg border border-neutral-200 p-4 text-center font-medium hover:border-brand-500 hover:text-brand-700"
              >
                {CATEGORY_LABELS[id]}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
