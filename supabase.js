
const SUPABASE_URL = "https://nnegwigjwuxqjtmjopxn.supabase.co";
const SUPABASE_KEY = "sb_publishable_N0YwHvXiWnDHplNYyZd2Ww_ErtqYvqd";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// Sécurité : aucune récupération massive de table.
// Maximum de 100 lignes par appel.
const MAX_ROWS_PER_REQUEST = 100;

async function getAllRows(table, columns = "*", maxRows = MAX_ROWS_PER_REQUEST) {
  if (
    !Number.isInteger(maxRows) ||
    maxRows < 1 ||
    maxRows > MAX_ROWS_PER_REQUEST
  ) {
    throw new Error(
      `La limite doit être comprise entre 1 et ${MAX_ROWS_PER_REQUEST} lignes.`
    );
  }

  const { data, error } = await supabaseClient
    .from(table)
    .select(columns)
    .limit(maxRows);

  if (error) {
    console.error(`Erreur sur ${table} :`, error);
    return null;
  }

  // Estimation de la taille JSON reçue (non compressée).
  const estimatedSize = new Blob([
    JSON.stringify(data)
  ]).size;

  console.info(
    `[Supabase] ${table} : ${data.length} lignes, environ ` +
    `${(estimatedSize / 1024).toFixed(2)} Ko`
  );

  if (estimatedSize > 100 * 1024) {
    console.warn(
      `Attention : la réponse de ${table} dépasse 100 Ko.`
    );
  }

  return data;
}

async function getPlayers() {
  return await getAllRows("players", "*", 100);
}
