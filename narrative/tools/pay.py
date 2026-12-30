"""Mission payouts (user decision 26 Nov 2026, verbatim: "Yes, but in GTA VI you can really rack up money.
Like 10s of thousands"). Ordinary jobs pay hundreds to low thousands; big jobs and heists $10k-$50k+;
story beats may cost money or pay nothing, as exceptions. Everyday 1974 prices stay real (token 35c, coffee 20c).

rewards.money        = total of the base payouts (for back-compat and the economy sim)
rewards.moneyByLead  = who gets paid (each lead keeps a separate wallet)
rewards.moneyIf      = branch adjustments: [{flag, lead, money, why}] applied at completion if the flag is set
rewards.payNote      = where the money comes from in the fiction (so nobody is paid by nothing)
Figures are a proposal to Gameplay (economy owner) and may be tuned by their simulation."""
T, D, N = "char.teddy_arce", "char.delphine_moore", "char.nick_varelas"

PAY = {
 "mission.dusk_on_broadway": ({T: 8}, [], "The residents passed a hat after the stick-up: eight dollars and a button. Teddy refused Mayhew's thousand a week and takes this."),
 "mission.night_desk": ({T: 120}, [], "A week's wages at the night desk, in an envelope from Prentiss."),
 "mission.hack": ({T: 380}, [], "Delroy's cab: fares and tips, after Delroy's cut. Half the locks: $240."),
 "mission.surcharge": ({T: 450}, [], "Feld pays $400 for the two deliveries; Augie slips him $50 to see nothing."),
 "mission.contact_sheet": ({T: 500}, [{"flag": "flag.locks_owed", "lead": T, "money": -480, "why": "Krause's Hardware: a floor of locks"}], "The Dispatch pays for the picture of Lisle and Mayhew together (Bernard set it up)."),
 "mission.the_club": ({D: 450}, [], "Delphine's own week, after Brannock's fifty. The club's pot isn't hers and is never counted as income."),
 "mission.yes": ({T: 500}, [{"flag": "flag.mayhew_saw_photo", "lead": T, "money": 500, "why": "Mayhew pays more to make the photograph go away"}],
                 "Half of Mayhew's first $1,000 week, in advance."),
 "mission.back_stairs": ({D: 600}, [], "The club passes a hat for film."),
 "mission.independence_day": ({T: 2000, D: 600}, [], "Mayhew's holiday rate; Delphine keeps the roll one of Lonnie's boys dropped."),
 "mission.five_am": ({T: 1500}, [], "What Mayhew pays Teddy for the dawn round."),
 "mission.tax_day": ({D: 1000}, [], "Bauer's fee for keeping his name out of it."),
 "mission.lunch_counter": ({}, [{"flag": "flag.branch_a_wire", "lead": T, "money": 1000, "why": "Calloway's witness expenses"}],
                           "No pay unless Teddy wears the wire (Branch A)."),
 "mission.contact_prints": ({D: 1200}, [], "Earl pays for Brannock's face or Wurtz's: cheaper than going on paying them."),
 "mission.cold_room": ({T: 2000}, [], "Fur District collections: the biggest week of the round."),
 "mission.brownout": ({}, [], "Exception: Nick runs up a $6,000 debt for the ice trucks, the favours and Teddy's envelope. He is asset-rich and cash-poor (that's M16's squeeze). The debt comes out of his M18 pay."),
 "mission.margin_call": ({N: 4000}, [], "The first of Lisle's bridge loan."),
 "mission.the_lease": ({D: 1500}, [], "Nick pays for what Lonnie's boys did to the shop."),
 "mission.cold_storage": ({N: 19000, T: 5000, D: 3500}, [],
                          "THE HEIST. Nick's $25,000 insurance claim on the 'missing' coats, less the $6,000 he owes from M15; Teddy's cut as the collector who saw it; Nick buys Delphine's negatives. She keeps the prints."),
 "mission.rewiring": ({}, [], "Exception: grief. Nothing is paid."),
 "mission.partners_meeting": ({N: 6000}, [], "Lisle's 'fee' for Nick's name on every hotel: the dirtiest money in the game."),
 "mission.carbon_copy": ({T: 2500, N: 1500}, [{"flag": "flag.branch_a_burned", "lead": T, "money": 2500, "why": "the stolen ledger's cash drawer"}],
                         "Mayhew's last envelope to Teddy; Lisle's August fee to Nick, paid over dinner."),
 "mission.the_address": ({T: 2000, D: 1500, N: 3000}, [], "Resignation night panic: Mayhew's hush money, the club's rainy-day jar for getting Tina away, Bauer buying a fur for cash."),
 "mission.shoebox": ({D: 4000}, [], "The club votes Delphine $4,000 for seven years of counting. The club's $18,000 is moved, not earned."),
 "mission.flip": ({N: 8000}, [], "Augie gives back what he skimmed off Nick's coats."),
 "mission.the_car": ({}, [], "Exception: the truth about 1971. Nothing is paid."),
 "mission.fire_watch": ({T: 2000, D: 1500}, [], "The firebug's pay, taken from Prentiss: Teddy's share and Delphine's."),
 "mission.exposure": ({D: 6500, N: 3000}, [], "Wurtz's locker cash. Delphine found it, so she takes the larger share; Nick bought the key."),
 "mission.the_march": ({}, [], "Exception: the march. Nothing is paid."),
 "mission.the_ledger": ({}, [
     {"flag": "flag.ledger_to_prosecutor", "lead": T, "money": 7500, "why": "witness relocation stipend"},
     {"flag": "flag.ledger_to_press", "lead": T, "money": 10000, "why": "the Dispatch buys the story"},
     {"flag": "flag.ledger_kept", "lead": T, "money": 35000, "why": "the pad's first month, run by Teddy"},
     {"flag": "flag.ledger_burned", "lead": T, "money": 0, "why": "nothing: that's the point"}],
     "Branch B sets the payout: Testimony $7.5k, Public $10k, New Pad $35k, Ashes $0."),
 "mission.closing": ({}, [
     {"flag": "flag.corwin_sold_on", "lead": N, "money": 40000, "why": "Lisle's people pay over the odds"},
     {"flag": "flag.corwin_kept", "lead": N, "money": -10000, "why": "real wiring and fans on eleven"},
     {"flag": "flag.corwin_to_council", "lead": N, "money": -1, "why": "a dollar the wrong way, on purpose"}],
     "The Corwin's fate sets Nick's payout."),
 "mission.lease": ({D: 4000}, [{"flag": "flag.delphine_shop", "lead": D, "money": -3000, "why": "the shop's first quarter's rent"}],
                   "The club's count settles and Delphine's share is paid out."),
 "mission.labor_day": ({T: 6000, D: 6000, N: 6000}, [], "THE FINALE. The $18,000 left from July, split three ways at the prow."),
}




def apply_one(m):
    if m["id"] not in PAY:
        return
    by, cond, note = PAY[m["id"]]
    r = m["rewards"]
    r["money"] = sum(by.values())
    if by: r["moneyByLead"] = dict(by)
    else: r.pop("moneyByLead", None)
    if cond: r["moneyIf"] = cond
    else: r.pop("moneyIf", None)
    r["payNote"] = note
    r.pop("debt", None)   # M15's $6,000 is taken out of Nick's M18 pay; there is no lender (Gameplay, 23 Dec)


def totals():
    leads = {T: 0, D: 0, N: 0}
    for by, cond, _ in PAY.values():
        for k, v in by.items(): leads[k] += v
    return leads
