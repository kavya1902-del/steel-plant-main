const conveyorsSeedData = [
  {
    conveyor_id: "CV-101",
    name: "Raw Material Conveyor 1",
    location: "Raw Material Handling",
    line_id: "RM-LINE-01"
  },
  {
    conveyor_id: "CV-102",
    name: "Coal Conveyor",
    location: "Coke Oven Section",
    line_id: "CO-LINE-01"
  },
  {
    conveyor_id: "CV-103",
    name: "Sinter Feed Conveyor",
    location: "Sinter Plant",
    line_id: "SP-LINE-01"
  },
  {
    conveyor_id: "CV-104",
    name: "Billet Transfer Conveyor",
    location: "Rolling Mill",
    line_id: "RMILL-LINE-01"
  },
  {
    conveyor_id: "CV-105",
    name: "Finished Goods Conveyor",
    location: "Dispatch Yard",
    line_id: "DY-LINE-01"
  }
];

module.exports = {
  conveyorsSeedData
};
