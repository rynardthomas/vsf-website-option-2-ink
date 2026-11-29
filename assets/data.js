/* VSF Attorneys concept — shared content and sample data.
 *
 * Firm facts (name, address, directors, practice areas, founding year, values) come from
 * svsattorneys.co.za and the firm's Facebook page (Nov 2026). Staff, leave, payslips and
 * enquiries are SAMPLE DATA for the pitch. In production these come from the database.
 */
window.VSF = (function () {
  "use strict";

  const firm = {
    name: "Van der Merwe + Saayman-Fourie Attorneys",
    short: "VSF Attorneys",
    founded: 1999,
    formerly: "Liezel Swart, Van der Merwe & Saayman Inc.",
    address: ["36 Rivier Street", "Potchefstroom", "2531"],
    phone: "018 297 5103",
    phoneHref: "+27182975103",
    email: "16@svsattorneys.co.za",
    hours: "Monday to Friday, 08:00 to 16:30",
    reach: "Based in Potchefstroom, working for clients across South Africa.",
    vision: "To be the premier law firm recognised for innovative legal solutions.",
    motto: "Consistency is the only currency.",
  };

  const practices = [
    {
      id: "debt",
      name: "Debt recovery",
      line: "Money owed to your business, recovered with persistence and good records.",
      intro: "Unpaid accounts drain a business slowly. We run recoveries from letter of demand to judgment and collection, with technology that tracks every file and a personal approach that keeps your customer relationships intact where they are worth keeping.",
      helps: ["Letters of demand and section 129 notices", "Summons, default judgment and warrants", "Instalment arrangements and acknowledgements of debt", "Emoluments attachment orders", "Monthly reporting on every file"],
      who: "Businesses, landlords, schools, medical practices and municipalities with accounts in arrears.",
      faq: [
        ["How quickly do you start?", "Once we have your instruction and the account documents, the letter of demand usually goes out within two working days."],
        ["Can I see where my files stand?", "Yes. You receive a regular report per file, and you can ask for an update at any time."],
      ],
    },
    {
      id: "animal",
      name: "Animal law",
      line: "Disease outbreaks, quarantine and compensation claims for farmers.",
      intro: "When an animal disease outbreak puts a farm under quarantine, the legal side moves fast and the stakes are a family's livelihood. We represent farmers through the quarantine phase, in disputes with the authorities, in compensation claims and in getting quarantine lifted.",
      helps: ["Compensation claims after outbreaks", "Representation during quarantine", "Disputes with state veterinary services", "Lifting of quarantine", "Advice for agricultural businesses"],
      who: "Farmers, feedlots, auction houses and agricultural businesses.",
      faq: [
        ["My farm has just been placed under quarantine. What now?", "Call us before you sign anything. We will explain your rights, what the authorities may and may not do, and what to document for a compensation claim."],
        ["Do you work outside the North West?", "Yes. We act for farmers across South Africa."],
      ],
    },
    {
      id: "commercial",
      name: "Commercial law",
      line: "Contracts, companies and non-profits set up properly from the start.",
      intro: "Good commercial advice is mostly about the problems you never have. We advise on and draft the agreements a business runs on, and guide companies and non-profit organisations through the Companies Act and the Non-Profit Organisations Act.",
      helps: ["Company registrations and shareholder agreements", "Commercial contracts and service agreements", "Non-profit organisations and NPO compliance", "Lease agreements", "Contract disputes"],
      who: "Owners of small and medium businesses, directors, and non-profit boards.",
      faq: [
        ["Can you review a contract before I sign it?", "Yes. Send it to us with a short note on what worries you, and we will quote before we start."],
        ["We are starting an NPO. Where do we begin?", "With the founding document. We help you choose the right structure and register it correctly."],
      ],
    },
    {
      id: "family",
      name: "Family law",
      line: "Divorce, custody and maintenance, handled with care and a clear head.",
      intro: "Family matters are emotionally charged, and the decisions made in them last for years. We give compassionate, personal advice on divorce, care and contact of children, and child maintenance, and we keep you informed at every step.",
      helps: ["Divorce, settled or contested", "Parenting plans, care and contact", "Child maintenance", "Antenuptial contracts", "Mediation"],
      who: "Individuals and families going through separation or changes in care.",
      faq: [
        ["Is our first conversation confidential?", "Yes, completely. Nothing you tell us goes further without your instruction."],
        ["Do we have to go to court?", "Not always. Many matters settle through negotiation or mediation, which is usually quicker and kinder for children."],
      ],
    },
  ];

  const directors = [
    { id: "maryke", name: "Maryke van der Merwe", initials: "MvdM", quals: "B.Proc, LLB", role: "Partner and director", note: "Leads the firm's family law work and most of its operations management, with 26 years in the legal profession.", email: "maryke@svsattorneys.co.za" },
    { id: "marlize", name: "Marlize Fourie", initials: "MF", quals: "LLB", role: "Director", note: "Director of the firm. Short profile to be confirmed with Marlize." },
    { id: "marelise", name: "Marelise Powell", initials: "MP", quals: "LLB, MBA", role: "Director", note: "Combines legal practice with business training, and writes the firm's insights on debt recovery." },
  ];

  const milestones = [
    { year: 1999, text: "The firm opens in Potchefstroom as Liezel Swart, Van der Merwe & Saayman Inc." },
    { year: 2024, text: "Twenty-five years of legal service, celebrated with clients and staff." },
    { year: 2026, text: "A firm of experienced attorneys, led by three directors, working nationwide." },
  ];

  const insights = [
    { title: "5 warning signs that your customer will default on payment", by: "Marelise Powell", minutes: 3, area: "debt", blurb: "Late payments rarely arrive without warning. Here is what to watch for before an account becomes a recovery file." },
    { title: "What to do in the first 48 hours of a farm quarantine", by: "VSF Attorneys", minutes: 4, area: "animal", blurb: "The records you keep in the first two days decide much of your compensation claim.", sample: true },
    { title: "Parenting plans: what a court looks for", by: "Maryke van der Merwe", minutes: 5, area: "family", blurb: "A practical guide to the plan that puts children first and holds up over time.", sample: true },
  ];

  /* ---------- Staff app sample data ---------- */

  // Leave allowances follow the Basic Conditions of Employment Act minimums.
  const leaveTypes = [
    { id: "annual", name: "Annual leave", perYear: 15, note: "15 working days a year" },
    { id: "sick", name: "Sick leave", perYear: 10, note: "30 days in each 3-year cycle" },
    { id: "family", name: "Family responsibility", perYear: 3, note: "3 days a year" },
    { id: "study", name: "Study leave", perYear: 5, note: "Firm policy: 5 days a year for exams" },
  ];

  // South African public holidays, Dec 2026 to Dec 2027 (Sunday holidays move to Monday).
  const holidays = {
    "2026-12-16": "Day of Reconciliation", "2026-12-25": "Christmas Day", "2026-12-26": "Day of Goodwill",
    "2027-01-01": "New Year's Day", "2027-03-22": "Human Rights Day (observed)", "2027-03-26": "Good Friday",
    "2027-03-29": "Family Day", "2027-04-27": "Freedom Day", "2027-05-01": "Workers' Day", "2027-06-16": "Youth Day",
    "2027-08-09": "National Women's Day", "2027-09-24": "Heritage Day", "2027-12-16": "Day of Reconciliation",
    "2027-12-25": "Christmas Day", "2027-12-27": "Day of Goodwill (observed)",
  };

  const departments = ["Directors", "Debt recovery", "Litigation", "Family law", "Commercial", "Finance", "Office"];

  // role: "staff" | "hr" | "director". Leave "used" is days already taken this cycle.
  const staff = [
    { id: "E001", name: "Maryke van der Merwe", title: "Partner and director", dept: "Directors", role: "director", start: "1999-02-01", birthday: "03-14", ext: "101", used: { annual: 6, sick: 1, family: 0, study: 0 } },
    { id: "E002", name: "Marlize Fourie", title: "Director", dept: "Directors", role: "director", start: "2003-07-01", birthday: "12-02", ext: "102", used: { annual: 9, sick: 2, family: 1, study: 0 } },
    { id: "E003", name: "Marelise Powell", title: "Director", dept: "Directors", role: "director", start: "2008-01-14", birthday: "08-21", ext: "103", used: { annual: 11, sick: 0, family: 0, study: 0 } },
    { id: "E004", name: "Elmarie Steyn", title: "HR and office manager", dept: "Office", role: "hr", start: "2010-03-01", birthday: "11-30", ext: "110", used: { annual: 8, sick: 3, family: 1, study: 0 } },
    { id: "E005", name: "Anika Botha", title: "Candidate attorney", dept: "Litigation", role: "staff", start: "2025-01-13", birthday: "12-04", ext: "131", used: { annual: 13, sick: 2, family: 0, study: 3 } },
    { id: "E006", name: "Lerato Mokoena", title: "Associate", dept: "Commercial", role: "staff", start: "2019-02-04", birthday: "05-09", ext: "121", used: { annual: 7, sick: 4, family: 2, study: 0 } },
    { id: "E007", name: "Chantelle du Toit", title: "Senior debt collector", dept: "Debt recovery", role: "staff", start: "2012-06-01", birthday: "12-01", ext: "141", used: { annual: 12, sick: 5, family: 1, study: 0 } },
    { id: "E008", name: "Riana Pretorius", title: "Paralegal", dept: "Family law", role: "staff", start: "2016-09-01", birthday: "01-22", ext: "151", used: { annual: 10, sick: 1, family: 0, study: 0 } },
    { id: "E009", name: "Naledi Khumalo", title: "Debt collector", dept: "Debt recovery", role: "staff", start: "2021-04-06", birthday: "07-17", ext: "142", used: { annual: 5, sick: 0, family: 3, study: 0 } },
    { id: "E010", name: "Jacques Venter", title: "Associate", dept: "Litigation", role: "staff", start: "2017-01-09", birthday: "10-11", ext: "132", used: { annual: 14, sick: 2, family: 0, study: 0 } },
    { id: "E011", name: "Sunette Kruger", title: "Legal secretary", dept: "Family law", role: "staff", start: "2006-02-01", birthday: "12-29", ext: "152", used: { annual: 3, sick: 0, family: 0, study: 0 } },
    { id: "E012", name: "Palesa Mahlangu", title: "Bookkeeper", dept: "Finance", role: "staff", start: "2014-11-03", birthday: "04-02", ext: "161", used: { annual: 9, sick: 6, family: 1, study: 0 } },
    { id: "E013", name: "Karin Swanepoel", title: "Debt collector", dept: "Debt recovery", role: "staff", start: "2023-08-01", birthday: "09-25", ext: "143", used: { annual: 15, sick: 1, family: 0, study: 0 } },
    { id: "E014", name: "Tumi Molefe", title: "Receptionist", dept: "Office", role: "staff", start: "2022-05-02", birthday: "06-30", ext: "100", used: { annual: 4, sick: 2, family: 0, study: 0 } },
    { id: "E015", name: "Marike Coetzee", title: "Candidate attorney", dept: "Commercial", role: "staff", start: "2025-01-13", birthday: "02-18", ext: "122", used: { annual: 6, sick: 0, family: 0, study: 5 } },
    { id: "E016", name: "Ilse van Wyk", title: "Legal secretary", dept: "Litigation", role: "staff", start: "2011-12-07", birthday: "11-27", ext: "133", used: { annual: 10, sick: 3, family: 2, study: 0 } },
    { id: "E017", name: "Zanele Dlamini", title: "Debt collector", dept: "Debt recovery", role: "staff", start: "2020-01-15", birthday: "03-03", ext: "144", used: { annual: 8, sick: 4, family: 1, study: 0 } },
    { id: "E018", name: "Hanlie Nel", title: "Messenger and filing", dept: "Office", role: "staff", start: "2009-07-01", birthday: "12-10", ext: "111", used: { annual: 12, sick: 2, family: 0, study: 0 } },
  ];

  // Sample pay figures for the payslip screen (rand, monthly). Fictional.
  const pay = {
    E001: 98000, E002: 92000, E003: 92000, E004: 38500, E005: 18500, E006: 46000, E007: 24800, E008: 26500, E009: 17900,
    E010: 52000, E011: 22400, E012: 29800, E013: 16800, E014: 14200, E015: 18500, E016: 23100, E017: 18400, E018: 13600,
  };

  const hrRequestTypes = ["Letter of employment", "Change of bank details", "Tax certificate (IRP5)", "Update personal details", "Equipment or IT", "Something else"];

  const announcements = [
    { title: "Office closes 18 December at 13:00", body: "The office reopens on 4 January 2027. Debt recovery keeps a skeleton staff on 21 and 22 December." },
    { title: "Year-end function", body: "Friday 11 December, 18:30 at the Potchefstroom Country Club. Partners welcome." },
  ];

  return { firm, practices, directors, milestones, insights, leaveTypes, holidays, departments, staff, pay, hrRequestTypes, announcements };
})();
