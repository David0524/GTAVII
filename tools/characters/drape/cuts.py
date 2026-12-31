"""The coats' cuts: metres. `suit` is Nick's (jacket.py's own numbers)."""
SUIT = dict(
    ease=(0.155, 0.125, 0.10), # over chest, waist, hips, all round
    ah=-0.25, hem=('thigh_l', -0.115), # armhole depth; hem: a joint and how far from it
    G=(0.062, -0.062), over=0.022, break_=0.035, # where the lapel meets the collar; the fronts past the middle; the roll's foot over the waist
    buttons=(0, 0.105), round=True, roll=True, roll_c=(0.004, -0.10), # buttons below the break; cut-away hem corners; lapels
    sleeve=(0.184, 0.152, 0.117), sleeve_len=0.056, back_in=0.02, away=0.0, # half widths at bicep, elbow, cuff
    soft=1.0, stay=1.0, pad=0.015, bands=lambda c: [], zip=None, open=0.0, lift=0.0, cuff_up=0.016, arm_soft=1.0, arm_bend=1.0, front_bend=1.0, # cuff_up: sleeve pushed up from the cuff, so it breaks at the elbow
    # finishing (jacket_kit.py): the lapel's point (none: no lapels), the collar's front corner, shoulder and back; pockets; buttons on the sleeves; shirt cuffs shown
    LP=(0.158, -0.098), outer=((0.150, -0.20), (0.075, 0.09)), collar=((0.126, -0.050), (0.040, -0.014), 0.034), stand=0.027, pockets='flap', sleeve_buttons=True, shirt_cuffs=True, vent=True, dart=True, rib=0.0, belt=False, long=False, fab=0)
C = lambda **k: {**SUIT, **k}
CUTS = dict(
    # suit, belly: collar and lapel meet at the collarbone, 10 cm down (at 6 the notch lay on the shoulder and stood up as a point); front_low: the fronts overlap nearly to the hem
    suit=C(G=(0.052, -0.098), LP=(0.155, -0.148), outer=((0.152, -0.24), (0.075, 0.09)), collar=((0.112, -0.098), (0.040, -0.014), 0.034), front_low=True, ease=(0.21, 0.245, 0.115), sleeve=(0.200, 0.170, 0.124), sleeve_len=0.060, cuff_up=0.044, arm_bend=0.22, front_bend=0.5),
    belly=C(front_drop=0.115, G=(0.052, -0.098), LP=(0.155, -0.148), outer=((0.152, -0.24), (0.075, 0.09)), collar=((0.112, -0.098), (0.040, -0.014), 0.034), front_low=True, ease=(0.19, 0.265, 0.33), sleeve=(0.200, 0.170, 0.124), sleeve_len=0.060, cuff_up=0.044, arm_bend=0.22, front_bend=0.5), # (Nick is a heavy man: the hem as wide as the belly, so it hangs straight)
    # Delphine's pantsuit: a woman's jacket of 1974, waisted, narrow high sleeves, wide lapels, no shirt cuffs
    pantsuit=C(ease=(0.135, 0.125, 0.055), ah=-0.215, hem=('thigh_l', -0.06), sleeve=(0.166, 0.140, 0.112), sleeve_len=0.052, cuff_up=0.030, arm_bend=0.3, front_bend=0.5, over=0.020, pad=0.003, sx=0.010, cap=1.012, shirt_cuffs=False, # (sx: the shoulder seam's end past the joint; cap: the sleeve head's fullness)
        LP=(0.140, -0.092), outer=((0.134, -0.19), (0.068, 0.085)), collar=((0.114, -0.048), (0.038, -0.014), 0.032)),
    sportcoat=C(over=0.010, buttons=(), open=0.075, stay=2.5),
    blouson=C(ease=(0.20, 0.19, 0.12), hem=('pelvis', 0.025), G=(0.030, -0.085), over=0.0, break_=0.26, buttons=(), round=False, roll=False, roll_c=(-0.012, -0.004), sleeve=(0.196, 0.172, 0.125), sleeve_len=0.060, back_in=0.0,
        soft=2.0, stay=60.0, pad=0.004, bands=lambda c: [(c['hem'] - 1, c['hem'] + 0.05, 0.86, (0, 1, 2)), (c['cuff'] - 1, c['cuff'] + 0.05, 0.74, (3, 4))], zip=0.46, lift=0.026, LP=None, collar=((0.078, -0.118), (0.034, -0.016), 0.034), stand=0.026, pockets='slant', sleeve_buttons=False, shirt_cuffs=False, vent=False, dart=False, rib=0.048, fab=1),
    cardigan=C(ease=(0.15, 0.14, 0.10), hem=('thigh_l', 0.0), G=(0.068, -0.030), over=0.014, break_=0.10, buttons=(0.02, 0.10, 0.18), round=False, roll=False, roll_c=(-0.002, -0.10), sleeve=(0.180, 0.150, 0.112), sleeve_len=0.050, back_in=0.0,
        soft=10.0, stay=250.0, pad=0.0, bands=lambda c: [(c['hem'] - 1, c['hem'] + 0.055, 0.88, (0, 1, 2)), (c['cuff'] - 1, c['cuff'] + 0.055, 0.78, (3, 4))], lift=0.018, LP=None, collar=None, pockets='patch', sleeve_buttons=False, shirt_cuffs=False, vent=False, dart=False, rib=0.052, fab=2),
    smock=C(ease=(0.20, 0.20, 0.17), hem=('calf_l', 0.07), over=0.020, break_=0.13, buttons=(0, 0.105, 0.21, 0.315, 0.42), round=False, sleeve=(0.192, 0.164, 0.128), back_in=0.0, soft=2.0, stay=25.0, pad=0.004, LP=(0.118, -0.092), outer=((0.112, -0.15), (0.060, 0.07)), collar=((0.100, -0.048), (0.034, -0.014), 0.032), pockets='patch', sleeve_buttons=False, dart=False, long=True, fab=3),
    overcoat=C(ease=(0.23, 0.22, 0.17), hem=('calf_l', -0.02), over=0.060, break_=0.10, buttons=(0, 0.13), round=False, sleeve=(0.206, 0.178, 0.142), sleeve_len=0.066, back_in=0.0, away=0.02, soft=1.4, stay=9.0, pad=0.010, LP=(0.172, -0.105), outer=((0.176, -0.20), (0.120, 0.10)), collar=((0.140, -0.048), (0.052, -0.016), 0.050), stand=0.033, pockets='slant', dart=False, belt=True, long=True, fab=1,
        bands=lambda c: [(c['wl'] - 0.045, c['wl'] + 0.005, 0.80, (0, 1, 2))]),
)
