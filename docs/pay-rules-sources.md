# Where the pay and tax rules come from

The sources behind the salary calculators, read when each was written. Check them each January, when most rates change.

## `src/features/salaries/lib/br-labor.ts`

Brazil's labour sums for a CLT employee in 2026: rescisão, férias, hora extra, FGTS and 13º salário. Used by the
calculator pages (src/lean/pages/salary-br-labor.tsx) and their script (src/lean/client/br-labor.ts). The INSS and
the income tax (IRRF, with Lei 15.270/2025's reduction) are src/features/salaries/lib/br-net.ts, never repeated here.

Sources (checked 2026-12-15):

- CLT (Decreto-Lei 5.452/1943): saldo de salário by the 30-day month; aviso prévio, art. 487 (§ 1º the indemnified
  notice counts as time of service, § 2º the employee who leaves without notice loses that pay); acordo, art.
  484-A (half the indemnified notice and half the FGTS fine, 80% of the FGTS balance); férias, arts. 130, 134,
  142, 143 (abono pecuniário, a third of the days), 145 and 146 (proportional férias, 1/12 a month or fraction of
  15 days or more); hora extra, art. 59 and CF art. 7º XVI (at least 50%); adicional noturno, art. 73 (20%, the
  night hour is 52'30"): https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm
- Aviso prévio proporcional: Lei 12.506/2011, 30 days plus 3 a year of service, at most 90; Nota Técnica
  CGRT/SRT/MTE 184/2012 counts the 3 days from the first full year.
- 13º salário: Lei 4.090/1962 (1/12 a month, 15 days make a month) and Lei 4.749/1965 (first half by 30
  November with no deduction, the rest by 20 December); INSS on it apart from the month's salary; IRRF taxed
  exclusively at source, with the reduction of Lei 9.250/1995 art. 3º-A § 3º (Lei 15.270/2025) and the simplified
  discount as an option (IN RFB 1.500/2014 art. 13 § 8º, from IN RFB 2.141/2023).
- Férias: IRRF apart from the month's salary (IN RFB 1.500/2014 art. 29, simplified discount § 5º); abono
  pecuniário and indemnified férias pay no INSS (Lei 8.212/1991 art. 28 § 9º, d and e-6) and no IRRF (Súmula 386
  STJ; Solução de Divergência Cosit 1/2009 for the abono); aviso prévio indenizado pays no IRRF (Lei 7.713/1988
  art. 6º V) and no INSS (STJ, Tema 478).
- FGTS: Lei 8.036/1990, art. 13 (3% a year), art. 15 (8%, 2% for apprentices), art. 18 (40% fine, 20% in an
  acordo), art. 20-D and its annex (saque-aniversário, Lei 13.932/2019): https://www.planalto.gov.br/ccivil_03/leis/l8036consol.htm
- DSR on overtime: Lei 605/1949 art. 7º and Súmula 172 TST; Sundays and holidays paid double: Súmula 146 TST.

## `src/features/salaries/lib/br-net.ts`

Brazil's salário líquido for a CLT employee in 2026: the gross monthly salary less the employee's INSS, the
income tax withheld (IRRF) and any other payroll deductions. Used by the calculator page
(src/lean/pages/salary-net.tsx), its script (src/lean/client/br-net.ts) and the monthly amount pages.

Sources (checked 2026-12-14):

- INSS: Portaria Interministerial MPS/MF nº 13, de 9 de janeiro de 2026, from 1 January 2026; the table for
  empregado, empregado doméstico and trabalhador avulso, and the ceiling (teto) of R$ 8.475,55:
  https://www.gov.br/previdencia/pt-br/noticias/2026/janeiro/beneficios-com-valor-acima-do-salario-minimo-sao-reajustados-em-3-9
- IRRF monthly table, deduction per dependent (R$ 189,59) and simplified discount (R$ 607,20), unchanged since
  Lei 15.191/2025, and the 2026 monthly reduction table: Receita Federal, "Tributação de 2026":
  https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026
- The reduction itself: Lei 15.270, de 26 de novembro de 2025, art. 3º-A of Lei 9.250/1995, in force from
  January 2026: https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15270.htm
- The reduction is read on the taxable salary itself, not on the tax base after deductions, and is capped at the
  tax the table gives: Receita Federal's worked examples,
  https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/exemplos-de-aplicacao-da-lei-15-270-2025

## `src/features/salaries/lib/es-net.ts`

Spain's sueldo neto for an employee on the Régimen General with a contrato indefinido in 2026: the gross annual
salary less the worker's Seguridad Social contributions and the IRPF withheld by the AEAT's procedimiento
general. Used by the calculator page (src/lean/pages/salary-es-net.tsx), its script (src/lean/client/es-net.ts)
and the yearly amount pages in Spanish (src/lean/pages/salary-amount.tsx). Common territory only: Navarra
and the País Vasco have their own IRPF.

Sources (checked 2026-12-15):

- Seguridad Social: Orden PJC/297/2026, de 30 de marzo, BOE-A-2026-7296 (bases from RDL 3/2026, art. 3):
  https://www.boe.es/buscar/act.php?id=BOE-A-2026-7296. Worker rates: contingencias comunes 4,70% (art. 4.a),
  desempleo indefinido 1,55% (art. 33.2.a.1º), formación profesional 0,10% (art. 33.2.c), MEI 0,15% (art. 16);
  base máxima 5.101,20 € a month (arts. 2.1 and 3); cotización adicional de solidaridad (art. 17).
- IRPF withholding: AEAT, "Algoritmo de cálculo del tipo de retención, ejercicio 2026", which follows the
  Reglamento del IRPF (RD 439/2007, arts. 80 to 89, https://www.boe.es/buscar/act.php?id=BOE-A-2007-6820) and the
  Ley 35/2006 (https://www.boe.es/buscar/act.php?id=BOE-A-2006-20764):
  https://sede.agenciatributaria.gob.es/static_files/Sede/Programas_ayuda/Retenciones/2026/Algoritmo%20Retenciones-2026_10sept.pdf
  The 10 September version changes only La Palma (RDL 23/2026); for everyone else the sums are the same all year.
- Scale: the withholding scale of art. 85.1 RIRPF (LIRPF art. 101.1), one scale for the state and the regions
  together, which is what the AEAT's own calculator and most simulators use; the regions' own scales only change
  the annual return (renta), not what the employer withholds.
- Checked against the AEAT's help for its 2026 withholding program (page 56), the only official 2026 worked
  example: 28.500 € with 1.700 € of contributions, single with no children, gives 15,96% and 4.548,60 € a year.
  This file gives exactly that (src/features/salaries/lib/es-net.test.ts):
  https://sede.agenciatributaria.gob.es/static_files/common/internet/dep/aplicaciones/modelos/rw/retenciones2026.pdf
- Not here: the SMI deduction of LIRPF D.A. 61ª (RDL 5/2026, art. 28), which the AEAT says is not carried into
  withholding in 2026, only into the annual return. RDL 38/2026 carries a larger one into withholding from 2027.

## `src/features/salaries/lib/fr-net.ts`

France: a month's gross pay (brut) to net for a full-time private-sector employee, on the 2026 rates, the way
the Urssaf's own simulator works it out (mon-entreprise.urssaf.fr, "Salaire brut / net"). Checked on
2026-12-14: these sums give its "net à payer avant impôt" to the cent for 1 500 € to 10 000 € brut, cadre or not.

Employee rates and bases, 2026 (Service-public, "Cotisations salariales - Salarié du secteur privé", checked
01/01/2026: https://entreprendre.service-public.gouv.fr/vosdroits/F2302):

- plafond mensuel de la Sécurité sociale (PMSS) 4 005 €; tranche 1 up to it, tranche 2 from 1 to 8 PMSS
- assurance vieillesse 6,90 % up to the PMSS, 0,40 % on all pay
- Agirc-Arrco 3,15 % (T1), 8,64 % (T2); CEG 0,86 % (T1), 1,08 % (T2); CET 0,14 % on all pay above the PMSS
- APEC (cadres) 0,024 % up to 4 PMSS
- CSG 9,2 % (6,8 % deductible, 2,4 % not) and CRDS 0,5 %, on 98,25 % of pay up to 4 PMSS, plus the employer's
  health and prévoyance contributions in full (art. L136-1-1 CSS)
  Assumptions, as the Urssaf simulator's defaults (https://mon-entreprise.urssaf.fr/simulateurs/salaire-brut-net):
- a company health plan (mutuelle) of 40 € a month, half paid by the employer (the legal minimum share)
- for a cadre, the employer's 1,50 % prévoyance on tranche 1 (ANI du 17 novembre 2017 relatif à la prévoyance des cadres)

Income tax withheld at source on the "taux neutre" (non-personalised rate), on the net taxable pay: net, plus the
non-deductible CSG and the CRDS, plus the employer's health contribution (art. 83 CGI; the employer's
prévoyance for death and disability stays deductible within its limits, so it is left out, where the Urssaf
simulator adds it). Grid for mainland France from 1 May 2026, loi de finances 2026 (BOFiP BOI-BAREME-000037,
https://bofip.impots.gouv.fr/bofip/11255-PGP.html/identifiant=BOI-BAREME-000037-20260407).

Update every January: the PMSS, the rates above and the taux neutre grid.

## `src/features/salaries/lib/in-labour.ts`

India's gratuity, salary hike and leave encashment calculators (src/lean/pages/salary-in-labour.tsx), in English.
The same code reads a form's fields on the server, which prints each page's example, and in the browser
(src/lean/client/in-labour.ts): text in, the result's rows (already in rupees) and the sentence under them out.
Every rule is quoted from a primary source, checked on IN_LABOUR_CHECKED (src/features/salaries/lib/in-copy.ts):

- Code on Social Security, 2020 (No. 36 of 2020; in force from 21 November 2025, PIB release 2192524,
  https://www.pib.gov.in/PressReleasePage.aspx?PRID=2192524; text https://www.indiacode.nic.in/handle/123456789/16823):
  s. 53(1): gratuity after continuous service of at least five years, on superannuation, retirement,
  resignation, death or disablement, or the end of a fixed-term contract; the five years are not needed on
  death, disablement or the expiry of fixed-term employment;
  s. 53(2): fifteen days' wages for every completed year of service or part of it in excess of six months, at
  the wages last drawn; pro rata for fixed-term employees;
  s. 53 Explanation 3: for a monthly rated employee, the monthly wage last drawn divided by 26, times 15;
  s. 53(3): no more than the amount the Central Government notifies; ₹20,00,000 under the repealed Payment of
  Gratuity Act, 1972 (S.O. 1420(E), 29 March 2018), kept in force by s. 164(2)(a);
  s. 2(88): wages are basic pay, dearness allowance and retaining allowance, plus whatever the excluded
  allowances take above half of all pay;
  First Schedule, Chapter V: every factory, mine, plantation, port and railway company, and every shop or
  establishment with ten or more employees on any day of the preceding twelve months.
  PIB release 2192524: "Fixed-term employees become eligible for gratuity after one year of continuous service
  (earlier five years)"; Social Security (Central) Rules, 2026 (G.S.R. 344(E), 8 May 2026).
- Income-tax Act, 2025 (https://egazette.gov.in/WriteReadData/2025/265620.pdf), s. 19(1) Table:
  Sl. 5: gratuity under the Payment of Gratuity Act, 1972 is deducted as far as it is the amount its s. 4(2) and
  (3) give (now s. 53(2) and (3) of the Code);
  Sl. 6: any other gratuity, the least of the gratuity received, the notified limit (₹20,00,000, CBDT
  Notification 16/2019, S.O. 1213(E)) and half a month's average salary of the last ten months for each
  completed year; s. 19(2)(a): the limit is for a whole working life;
  Sl. 13: a Central or State Government employee's leave encashment at retirement is deducted in full;
  Sl. 14: anyone else's, the least of the cash equivalent of earned leave at credit (counting no more than
  thirty days for every year of actual service), ten months' average salary, the notified limit (₹25,00,000
  from 1 April 2023, CBDT Notification 31/2023, PIB release 1927265) and the payment received; s. 19(2)(f):
  the limit is for a whole working life;
  s. 19(2)(b): "salary" for Sl. 6 and 14 is basic pay and dearness allowance;
  s. 536(2)(j): notifications under the 1961 Act stay in force under the 2025 Act.
- CCS (Leave) Rules, 1972, rule 39(2)(b) (DoPT, https://documents.doptcirculars.nic.in/D2/D02est/updatedccsleaverulesN9ExV.pdf):
  the cash equivalent of earned leave is pay plus dearness allowance divided by 30, times the days of leave.

## `src/features/salaries/lib/in-tax.ts`

India's in-hand salary from a CTC (cost to company) for tax year 2026-27 (1 April 2026 to 31 March 2027), the
first year of the Income-tax Act, 2025, which replaced the 1961 Act from 1 April 2026 (Budget speech 2026-27,
para 99, https://www.indiabudget.gov.in/doc/budget_speech.pdf; the Budget changed no slab or rate). Every rule
below is quoted from a primary source:

- Income-tax Act, 2025 (No. 30 of 2025, Gazette of India 21 August 2025,
  https://egazette.gov.in/WriteReadData/2025/265620.pdf):
  s. 202(1): the new regime's rates, the default unless the person opts out (Table, Sl. 1-7);
  s. 202(2)(a)(iv) and (xii): under it, no deduction for professional tax (s. 19(1) Table Sl. 1) and none
  under Chapter VIII (s. 123, the old 80C) other than those it names;
  s. 19(1) Table Sl. 1: professional tax ("tax on employment as per article 276(2)") is deducted in full;
  s. 19(1) Table Sl. 2: standard deduction ₹75,000 under s. 202(1), ₹50,000 in any other case;
  s. 156(1): old regime rebate, the tax or ₹12,500, whichever is less, if total income is at most ₹5,00,000;
  s. 156(2): new regime rebate, the tax or ₹60,000 if income is at most ₹12,00,000, and above it the tax less
  the income over ₹12,00,000 (marginal relief), so tax never exceeds the income above ₹12 lakh;
  s. 123 with Schedule XV (f): an employee's own contribution to a recognised provident fund counts towards
  the ₹1,50,000 deduction (old regime only);
  Schedule XI para 6(a): the employer's provident fund contribution is taxed only above 12% of salary, and
  s. 17(1)(h) [perquisites] only above ₹7,50,000 a year with NPS and superannuation, neither reached here.
- Finance Bill, 2026 (https://www.indiabudget.gov.in/doc/Finance_Bill.pdf; Finance Act, 2026 assented
  30 March 2026, no change to these rates): s. 2(15)-(16), Health and Education Cess at 4% of tax and
  surcharge; First Schedule Part III Paragraph A(I), the old regime's rates for salary in tax year 2026-27
  (nil to ₹2,50,000, 5% to ₹5,00,000, 20% to ₹10,00,000, 30% above). Surcharge starts above ₹50 lakh of
  income (Part III Paragraph F; https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1),
  so this module stops at a CTC of ₹50 lakh, where taxable income is always below it.
- EPF: employee and employer each pay 12% of basic wages
  (https://www.epfindia.gov.in/site_docs/PDFs/MiscPDFs/ContributionRate.pdf). The statutory wage ceiling rose
  from ₹15,000 to ₹25,000 a month on 17 September 2026 (Gazette S.O. 5109(E); PIB release 2313829,
  https://www.pib.gov.in/PressReleasePage.aspx?PRID=2313829). The employer's share (8.33% to the pension
  scheme, the rest to EPF) is all inside the CTC, so its split does not change the in-hand pay.
- Professional tax: a state tax of at most ₹2,500 a year (Constitution, article 276(2); Lok Sabha answer,
  https://eparlib.nic.in/bitstream/123456789/614629/1/116375.pdf). Some states charge less or none.
- Basic pay at 50% of CTC is an assumption, not a rule: the labour codes in force since 21 November 2025 count
  allowances above half of pay as wages (Lok Sabha reply, https://eparlib.sansad.in/bitstream/123456789/3017859/1/AS218_TkgMZU.pdf).

The sums take a full year at today's rules (the EPF ceiling of ₹25,000 for all 12 months), no gratuity, bonus
or insurance inside the CTC, no other income, and amounts kept to the paisa until shown.

## `src/features/salaries/lib/mx-labor.ts`

Mexico's aguinaldo and finiquito (or liquidación) for an employee in 2026, gross and after the ISR withheld. Used by
the calculator pages (src/lean/pages/salary-mx-labor.tsx) and their script (src/lean/client/mx-labor.ts). The ISR
tariff, UMA and minimum wage are Mexico's sueldo neto calculator's (./mx-net.ts). General minimum wage zone.

Sources (checked 2026-12-15):

- Ley Federal del Trabajo, https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf:
  art. 87 aguinaldo of at least 15 days' salary, paid before 20 December, and the part for the time worked by who
  did not work the whole year; art. 76 (reform DOF 27-12-2022) 12 days of vacation in the first year, two more a
  year up to 20 in the fifth, then two more every five years; art. 79 vacations are paid out in proportion to the
  time worked when the job ends before the year; art. 80 prima vacacional of at least 25%; art. 89 a monthly salary
  is divided by 30 for the daily one, and indemnities take the daily salary with the share of the benefits of
  art. 84 (the salario diario integrado); art. 162 prima de antigüedad of 12 days a year, on a salary of at least
  the minimum wage and at most twice it (art. 485 and 486), owed on any dismissal and on a resignation after 15
  years; art. 48 three months' salary for an unjustified dismissal; art. 50 fr. II 20 days a year when the employer
  refuses to reinstate the worker (art. 49) or the worker leaves for the employer's fault (art. 51 and 52).
- Ley del ISR art. 93: fr. XIV exempts the aguinaldo up to 30 UMA and the prima vacacional up to 15 UMA; fr. XIII
  exempts indemnities and the prima de antigüedad up to 90 UMA for each year of service, a fraction of more than
  six months counting as a year; fr. I exempts the minimum-wage worker's legal minimum benefits. Art. 96, last
  paragraph: payments for separation are withheld at the rate of the ISR on the last ordinary monthly salary over
  that salary, or by the tariff when they are less than that salary. Reglamento de la LISR art. 174: the optional
  withholding for the aguinaldo and prima vacacional (÷ 365 × 30,4, added to the month's salary, the extra ISR
  over that monthly amount is the rate).
- UMA 2026 $117.31 (INEGI); minimum wage 2026 $315.04 (CONASAMI): see ./mx-net.ts.
  Methods chosen here, said on the pages: proportional parts count days (÷ 365); the 3 months are 90 days; the
  prima de antigüedad and the 20 days are paid for the fraction of a year too; the separation rate applies to the
  taxed part only; the pending salary and vacation days are taxed at the month's art. 96 rate (tariff and subsidio
  in proportion to the days); the aguinaldo and prima vacacional by art. 174 RLISR; the worker's IMSS quotas only
  on the pending salary days. Salarios caídos (art. 48) and PTU are not included.

## `src/features/salaries/lib/mx-net.ts`

Mexico's sueldo neto for an employee paid by the month in 2026: the gross monthly salary less the ISR withheld
(after the subsidio para el empleo) and the worker's IMSS quotas. Used by the calculator page
(src/lean/pages/salary-mx-net.tsx) and its script (src/lean/client/mx-net.ts). General minimum wage zone.

Sources (checked 2026-12-15):

- ISR: monthly tariff of art. 96 LISR, Anexo 8 de la Resolución Miscelánea Fiscal para 2026, DOF 28-12-2025:
  https://dof.gob.mx/nota_detalle.php?codigo=5777219&fecha=28/12/2025 and
  https://www.sat.gob.mx/minisitio/NormatividadRMFyRGCE/documentos2026/rmf/anexos/Anexo-8-RMF-2026_DOF-28122025.pdf
  The first update since 2023 (art. 152 LISR, inflation factor 1.1321); rates unchanged, limits and fixed
  quotas raised. Rows read from UNAM FCA's copy (Consultorio Fiscal 874, "Cuadros de información permanente
  2026") because dof.gob.mx and sat.gob.mx did not load from here; every fixed quota follows from the row above
  it to the cent, and every limit is the 2023 limit × 1.1321.
- Subsidio para el empleo: Decreto que modifica el diverso que otorga el subsidio para el empleo, DOF 31-12-2025,
  https://dof.gob.mx/nota_detalle.php?codigo=5777649&fecha=31/12/2025: 15,02% of the monthly UMA for monthly
  income up to $11,492.66, credited against the month's ISR; what the ISR does not use is neither paid out nor
  carried over (decree of DOF 01-05-2024, art. primero). January 2026 used 15,59% of the 2025 UMA ($536.21);
  this file uses the February to December figure.
- UMA 2026: INEGI, DOF 09-01-2026, from 1 February 2026: $117.31 a day, $3,566.22 a month:
  https://www.inegi.org.mx/temas/uma/
- Minimum wage 2026: CONASAMI resolution, DOF 09-12-2025: $315.04 a day (general zone):
  https://www.gob.mx/conasami/articulos/se-publican-en-el-diario-oficial-de-la-federacion-los-salarios-minimos-vigentes-a-partir-del-1-de-enero-de-2026
  Who earns only the minimum wage has no ISR withheld (art. 96 LISR), and the employer pays their IMSS quotas
  (art. 36 Ley del Seguro Social).
- IMSS worker quotas, Ley del Seguro Social (https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf), on the
  salario base de cotización (SBC): enfermedad y maternidad 0,40% of the SBC above 3 UMA (art. 106 fr. II, after
  the 19th transitory article's cuts), prestaciones en dinero 0,25% (art. 107), gastos médicos de pensionados
  0,375% (art. 25), invalidez y vida 0,625% (art. 147), cesantía y vejez 1,125% (art. 168 fr. II, unchanged by
  the 2020 reform, which raises only the employer's share). SBC capped at 25 UMA (art. 28).
- SBC: the daily salary with the legal minimum benefits (integration factor 1.0493): aguinaldo of 15 days (LFT
  art. 87), 12 days of vacation in the first year (art. 76, reform DOF 27-12-2022) with a 25% prima vacacional
  (art. 80): (365 + 15 + 12 × 25%) / 365. https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf
- A month is 30.4 days, the average month the SAT and the subsidio decree use.
  No official 2026 worked example was found; the tests check the tariff by hand at $10,000 and $20,000.

## `src/features/salaries/lib/us-tax.ts`

US take-home pay on a wage, for tax year 2026: a single filer with the standard deduction, federal income tax and
the employee's FICA (Social Security and Medicare). State and local tax, credits, pre-tax savings and other
deductions are left out, so it is an estimate. Sources, checked 2026-12-14:

- Brackets and standard deduction: IRS Rev. Proc. 2025-32, sec. 4.01 Table 3 (unmarried individuals) and
  sec. 4.14(1), in Internal Revenue Bulletin 2025-45, https://www.irs.gov/irb/2025-45_IRB
  (PDF: https://www.irs.gov/pub/irs-drop/rp-25-32.pdf).
- Social Security 6.2% up to $184,500 and Medicare 1.45% with no limit: IRS Publication 15 (2026),
  https://www.irs.gov/publications/p15; the same base in SSA's 2026 COLA fact sheet,
  https://www.ssa.gov/news/en/cola/factsheets/2026.html.
- Additional Medicare Tax, 0.9% withheld on wages over $200,000 whatever the filing status: IRS Topic 560,
  https://www.irs.gov/taxtopics/tc560, and Topic 751, https://www.irs.gov/taxtopics/tc751.
- States with no tax on wages (8 with no individual income tax, and Washington, which taxes capital gains only):
  Tax Foundation, 2026 State Income Tax Rates and Brackets,
  https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/.
