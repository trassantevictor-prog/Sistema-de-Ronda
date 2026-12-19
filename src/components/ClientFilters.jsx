import { FILTER_OPTIONS, GRUPO_OPTIONS } from "../constants";

// O que: busca, filtro por grupo (N1–N4, C1–C3, S3) e filtro por situação. Conceito: inputs controlados — o valor mora no App.
// Por quê: o App filtra a lista com esses valores; a tela reage na hora, a cada toque.
// Obs.: "grupoOptions" muda durante o plantão (só os grupos da estratégia); fora dele vale a lista completa (GRUPO_OPTIONS).
export default function ClientFilters({ search, onSearchChange, filter, onFilterChange, grupo, onGrupoChange, grupoOptions = GRUPO_OPTIONS }) {
  return (
    <div className="row">
      <input type="search" maxLength={80} placeholder="Buscar cliente..." value={search} onChange={(event) => onSearchChange(event.target.value)} />
      <select value={grupo} onChange={(event) => onGrupoChange(event.target.value)} aria-label="Filtrar por grupo">
        {grupoOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <select value={filter} onChange={(event) => onFilterChange(event.target.value)} aria-label="Filtrar clientes">
        {FILTER_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}