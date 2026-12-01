
async function getTeams() {
  return await getAllRows("teams");
}

async function getPlayerJourneys() {
  return await getAllRows("player_journeys");
}

async function getPlayerStatistics() {
  return await getAllRows("player_statistics");
}

async function getPlayerRelations() {
  return await getAllRows("player_relations");
}

async function getTeammateGroups() {
  return await getAllRows("teammate_groups");
}

async function getSelectionGroups() {
  return await getAllRows("selection_groups");
}
