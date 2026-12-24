// Text for the About window: intro, education, location, jobs, open-source work and awards.
// Loads as a browser <script> (window.ABOUT) and via Node require.

const ABOUT = {
  intro: "I build systems software and Swift SDKs.",
  education: "MS CS, Texas A&M–Corpus Christi, Dec 2026",
  location: "Corpus Christi, Texas",
  jobs: [
    {
      title: "Esri: Software Engineer Intern, ArcGIS Maps SDK for Swift",
      dates: "Aug 2026",
      text: "Built a telemetry component, moved 25+ test files to Swift Testing, and extracted the OpenAPI generator. The internship led to a full-time offer.",
    },
    {
      title: "Conrad Blucher Institute: Graduate Research Assistant",
      dates: "Jun 2025 – Dec 2026",
      text: "Worked on the SOLWEIG pipeline. Taught 12 REEU undergraduates.",
    },
    {
      title: "TCS: Systems Engineer",
      dates: "Aug 2021 – Dec 2024",
      text: "Wrote C++/ACE for Ericsson nodes. Cut about 40 minutes from upgrade-package preparation. Took KeyLime TPM attestation to a production trial.",
    },
  ],
  openSource: [
    {
      title: "Apple swift-collections: Heap build fix",
      dates: "Nov 2026",
      text: "Fixed a build failure in the Heap module that broke code calling its invariant check in builds with internal checks enabled. Aligned the function's access level across build configurations and added a regression test. Released in Swift Collections 1.7.6.",
      links: [{ label: "Pull request #825", url: "https://github.com/apple/swift-collections/pull/825" }],
    },
    {
      title: "Swift runtime: reference-counting bug I helped surface",
      dates: "Nov 2026",
      text: "My benchmarks of a proposed Deque change showed 8-thread copies still cost about 1,900 ns, against under 1 ns for Array's empty storage. The maintainer traced it to the runtime, and the maintainer's fix is merged.",
      links: [
        { label: "My benchmark", url: "https://github.com/apple/swift-collections/pull/843#issuecomment-6701581545" },
        { label: "Runtime fix", url: "https://github.com/swiftlang/swift/pull/94088" },
      ],
    },
    {
      title: "Apple swift-temporal-sdk: tracing tests on InMemoryTracer",
      dates: "Nov 2026",
      text: "Replaced the SDK's custom test tracer with the upstream InMemoryTracer from swift-distributed-tracing. The inbound tests now also check that each span's parent is the caller's span. Merged.",
      links: [{ label: "Pull request #214", url: "https://github.com/apple/swift-temporal-sdk/pull/214" }],
    },
  ],
  awards: [
    {
      title: "IslanderHack 2026, 1st place: HatchWatch",
      dates: "Oct 2026",
      text: "Won first place with team Oceanos. Received an interview invite for the MLH Commit Fellowship.",
    },
    {
      title: "National Cyber League",
      dates: "Fall 2026",
      text: "Team Game: 14th of 3,034 in the Standard Student Bracket (100th percentile), 3000/3000 at 98.8% accuracy. Individual Game: 166th of 5,961 (98th percentile).",
      links: [
        { label: "Team report", url: "https://cyberskyline.com/report/L8575919JC3T" },
        { label: "Individual report", url: "https://cyberskyline.com/report/PYUX6VP9JCVL" },
      ],
    },
    {
      title: "National Cyber League",
      dates: "Spring 2026",
      text: "Team Game: 19th of 3,634 (100th percentile), 3000/3000, all 9 categories complete, Cryptography 360/360 at 100% accuracy. Individual Game: 288th of 7,010 (96th percentile).",
      links: [
        { label: "Team report", url: "https://cyberskyline.com/report/QVMJ0UQTMN3V" },
        { label: "Individual report", url: "https://cyberskyline.com/report/704V1W42KQ1Q" },
      ],
    },
    {
      title: "Outstanding Project Award, Advanced Software Engineering",
      dates: "Spring 2026",
      text: "For CodeGuardian. Awarded to our three-person team.",
    },
    {
      title: "Invent for the Planet 2026, 2nd place: SproutRoute",
      dates: "2026",
      text: "Runner-up at Texas A&M University–Corpus Christi with team Sprout Route.",
      links: [{ label: "Winners page", url: "https://www.tamucc.edu/research/student-research/invent-for-the-planet-past-winners.php" }],
    },
    {
      title: "IslanderHack 2025, 2nd place: bAI Watch",
      dates: "2025",
      text: "Placed second with team bAI Watch.",
      links: [{ label: "Devpost", url: "https://devpost.com/software/bai-watch" }],
    },
  ],
};

if (typeof window !== "undefined") { window.ABOUT = ABOUT; }
if (typeof module !== "undefined") { module.exports = { ABOUT }; }
