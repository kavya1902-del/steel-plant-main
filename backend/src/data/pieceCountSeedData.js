const pieceCountSeedData = [
  {
    batch_id: "PC-BATCH-1001",
    process_id: "PR-2001",
    product_type: "TMT Bar",
    section_size: "12 mm",
    length: "12 m",
    grade: "Fe 500D",
    line_id: "RM-LINE-01",
    machine_id: "CUTTER-01",
    shift: "A",
    operator_name: "Operator 1",
    expected_count: 10,
    actual_count: 0,
    status: "In Progress"
  },
  {
    batch_id: "PC-BATCH-1002",
    process_id: "PR-2002",
    product_type: "Wire Rod",
    section_size: "8 mm",
    length: "6 m",
    grade: "Fe 550",
    line_id: "RM-LINE-02",
    machine_id: "CUTTER-02",
    shift: "B",
    operator_name: "Operator 2",
    expected_count: 24,
    actual_count: 0,
    status: "In Progress"
  }
];

module.exports = {
  pieceCountSeedData
};
