export function Formulario({ action, valores, erro, botao }) {
  return (
    <form action={action} className="formulario" noValidate>
      {valores.id ? <input type="hidden" name="id" value={valores.id} /> : null}
      {erro ? (
        <p className="erro" role="alert">
          {erro}
        </p>
      ) : null}
      <label>
        Nome
        <input name="nome" defaultValue={valores.nome} maxLength={150} />
      </label>
      <label>
        Tipo
        <select name="tipo" defaultValue={valores.tipo === "serie" ? "serie" : "filme"}>
          <option value="filme">Filme</option>
          <option value="serie">Série</option>
        </select>
      </label>
      <label>
        Gênero
        <input name="genero" defaultValue={valores.genero} maxLength={60} />
      </label>
      <div className="duas">
        <label>
          Ano
          <input name="ano" inputMode="numeric" defaultValue={valores.ano} maxLength={4} />
        </label>
        <label>
          Nota
          <input
            name="nota"
            inputMode="decimal"
            defaultValue={valores.nota}
            placeholder="0 a 10"
          />
        </label>
      </div>
      <p className="dica">A nota vai de 0 a 10 e pode ficar vazia.</p>
      <button type="submit" className="botao botao-principal">
        {botao}
      </button>
    </form>
  );
}
