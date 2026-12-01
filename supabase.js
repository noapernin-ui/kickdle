const SUPABASE_URL = "https://nnegwigjwuxqjtmjopxn.supabase.co";
const SUPABASE_KEY = "sb_publishable_N0YwHvXiWnDHplNYyZd2Ww_ErtqYvqd";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);


async function getAllRows(table, columns = "*") {
  const pageSize = 1000;
  let allRows = [];

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabaseClient
      .from(table)
      .select(columns)
      .range(from, from + pageSize - 1);

    if (error) {
      console.error(`Erreur sur ${table} :`, error);
      return null;
    }

    allRows.push(...data);

    if (data.length < pageSize) {
      break;
    }
  }

  return allRows;
}

async function getPlayers() {
  return await getAllRows("players");
}
