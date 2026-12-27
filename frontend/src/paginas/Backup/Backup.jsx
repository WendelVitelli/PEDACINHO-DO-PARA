import { hoje, api } from "../../util.jsx";

export function Backup({ recarregar, ...dados }) {
  return <div className="panel">
    <p><a className="btn btn-secondary" download={`backup-${hoje()}.json`} href={"data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ dados }))}>Fazer backup</a></p>
    <label>Restaurar backup (substitui todos os dados)<input type="file" accept=".json" onChange={async e => {
      const campo = e.target, arquivo = campo.files[0];
      if (!arquivo || !confirm("Substituir TODOS os dados atuais por este backup?")) return;
      try { await api("backup", "POST", JSON.parse(await arquivo.text())); await recarregar(); alert("Backup restaurado."); }
      catch (err) { alert(err.message); }
      campo.value = "";
    }} /></label>
  </div>;
}
