"""The hung trousers (trousers.py) as a part any kit can take: pressed crease, seams, pockets, turned hems, reduced mesh, weights, maps.
  P = trousers_part(npz, export dir it was made from, triangles)
  P['rest'], P['tri'], P['sj'], P['sw'] (bytes), P['uvp'] (pixels in a 2048 x 1024 half, v up), P['vc'] (light and shade per vertex), P['hide'] (body vertices),
  P['maps'] = (light and seams 0..1, tangent-space normals, roughness), each 1024 x 2048; P['top'] height of the waistband at rest"""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0]); from finish import *
unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12); sm = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
def trousers_part(npz, d, target=1900, crease=True):
    d = os.path.abspath(d); o = Lead(d); z = np.load(npz); tmp = f'{d}/trousers'; os.makedirs(tmp, exist_ok=True); idle = o.M['idle']; E = {k: z[k] for k in z.files if k[0] == 'e'}; flat, tri, panel = z['flat'], z['tri'], z['panel']; Yk, Yh, D, xf, xb = (float(z[k]) for k in ('Yk', 'Yh', 'D', 'xf', 'xb'))
    ids = sew_ids(len(flat), z['seams']); x = together(z['x'], ids); sewn = together(z['sewn'], ids); body = skin(idle, o.pos, o.sj, o.sw); T, W, _ = closest(o.pos, o.tri, sewn); w = weights_at(o, T, W); bad = [o.ji[n] for n in o.ji if any(s in n for s in ('arm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky', 'foot', 'ball'))]
    for s in 'lr': w[:, o.ji[f'calf_{s}']] += w[:, o.ji[f'foot_{s}']] + w[:, o.ji[f'ball_{s}']]
    w[:, bad] = 0; w /= w.sum(1, keepdims=True) + 1e-9; w = smooth(w, tri, ids, 45); sj, sw = top4(w)
    n0 = unit(smooth(seam_normals(x, tri, ids), tri, ids, 2)); xc = np.where(panel < 2, xf, xb); dc = abs(abs(flat[:, 0]) - xc); y = flat[:, 1]; long = sm((-y - 0.12) / 0.16) # (the crease runs from the hip to the hem)
    if crease: x = together(x + n0 * (0.0045 * np.exp(-(dc / 0.009) ** 2) * long)[:, None], ids)
    nrm = seam_normals(x, tri, ids); nrm = unit(smooth(nrm, tri, ids, 1)); low = reduce(tmp, x, nrm, tri, target); used = np.unique(low); re = np.full(len(x), -1); re[used] = np.arange(len(used)); lt = re[low]; lid = np.unique(ids[used], return_inverse=True)[1]; ln = seam_normals(x[used], lt, lid)
    ao = shade(x, nrm, tri, [(body, o.tri)]); ao = smooth(together(ao[:, None], ids), tri, ids, 3)[:, 0]
    K = 940.; off = {0: (0.05, 0), 1: (0.60, 0), 2: (0.71, 0), 3: (1.36, 0)}; TOPV = 1.05; uv = (flat + np.array([off[int(k)] for k in panel]) + [0, TOPV]) * K; print('trousers uv', uv.min(0).round(), uv.max(0).round()); H, Wd = 1024, 2048
    P = dict(x=[x[used]], tri=[lt], uvp=[uv[used]], src=[used], vc=[ao[used] / np.median(ao)]); Ps, Ns = samples(x[used], lt, ln, 0.005); kd = cKDTree(Ps)
    for k in range(4): # the hems, turned in
        e = [v for v in E[f'e{k}_hem'] if re[v] >= 0]; p = x[e]; n = nrm[e]; i = kd.query(p + [0, 0.03, 0])[1]; r = np.stack([p, p - n * 0.003, Ps[i] - Ns[i] * 0.0045], 1).reshape(-1, 3); g = np.array([t for a in range(len(e) - 1) for b in range(2) for t in ((a * 3 + b, a * 3 + 3 + b, a * 3 + b + 1), (a * 3 + 3 + b, a * 3 + 4 + b, a * 3 + b + 1))]); u = np.repeat(np.linspace(0, 1, len(e)), 3) * 60 + 1900; v = np.tile([0, 0.2, 1], len(e)) * 30 + 8
        P['x'].append(r); P['tri'].append(g); P['uvp'].append(np.c_[u, v]); P['src'].append(np.repeat(e, 3)); P['vc'].append(np.tile([0.75, 0.6, 0.4], len(e)))
    b = np.cumsum([0] + [len(a) for a in P['x'][:-1]]); X = np.concatenate(P['x']); src = np.concatenate(P['src']); part = dict(rest=unskin(idle, X, sj[src], sw[src] / 255.), tri=np.concatenate([t + c for t, c in zip(P['tri'], b)]), sj=sj[src], sw=sw[src], uvp=np.concatenate(P['uvp']), vc=np.concatenate(P['vc']), top=float(z['top']))
    # ---- maps ----
    uvl = uv[used]; ti, bc = raster(uv, tri, Wd, H); m = ti >= 0; N = fill(lerp(nrm, tri, ti, bc), m); A = fill(lerp(ao[:, None], tri, ti, bc)[..., 0], m); Tn, Bn = tangents(x[used], uvl, lt, ln); t2, b2 = raster(uvl, lt, Wd, H); m2 = t2 >= 0; n_, t_, b_ = (lerp(a, lt, t2, b2) for a in (ln, Tn, Bn)); n_, t_, b_ = (unit(a) for a in (n_, t_, b_)); N = unit(N)
    nm = np.stack([(N * t_).sum(2), (N * b_).sum(2), (N * n_).sum(2)], 2); nm[~m2] = [0, 0, 1]; nm[..., 2] = np.maximum(nm[..., 2], 0.2); nm = unit(nm); yy, xx = np.mgrid[0:H, 0:Wd]; pan = np.full((H, Wd), -1); pan[m] = panel[tri[ti[m]][:, 0]]; hg = np.zeros((H, Wd)); dk = np.ones((H, Wd)); gr = lambda dd, a=0.0006, s=0.0018: -a * np.exp(-(dd / s) ** 2)
    for k in range(4):
        mk = pan == k; q = np.stack([(xx[mk] + 0.5) / K, (yy[mk] + 0.5) / K - TOPV], 1) - off[k]; ax_ = abs(q[:, 0]); fy = -q[:, 1]; hh = np.zeros(len(q)); dd_ = np.ones(len(q)); C = lambda n: cKDTree(np.concatenate([np.linspace(a, c, 8, endpoint=False) for a, c in zip(flat[E[f'e{k}_{n}']][:-1], flat[E[f'e{k}_{n}']][1:])])).query(q)[0]
        for n in ('side', 'inn', 'crotch'): dd = C(n); hh += gr(dd); dd_ *= 1 - 0.3 * np.exp(-(dd / 0.002) ** 2)
        if crease: hh += 0.0011 * np.exp(-(abs(ax_ - (xf if k < 2 else xb)) / 0.003)) * sm((fy - 0.14) / 0.12)
        dd = C('hem'); hh += gr(dd - 0.032, 0.00025, 0.0012)
        if k < 2: # a slanted pocket at the side; the fly on the left front
            sx = float(abs(flat[E[f'e{k}_side']][:, 0]).max()); t = np.clip((fy - 0.035) / 0.16, 0, 1); line = (sx - 0.055) + 0.040 * t; g = abs(ax_ - line) * 0.96; on = (fy > 0.035) & (fy < 0.195); hh += np.where(on, gr(g, 0.0009, 0.0016) + gr(g - 0.006, 0.0003, 0.001) * (ax_ < line), 0); dd_ *= np.where(on, 1 - 0.45 * np.exp(-(g / 0.0018) ** 2), 1)
            if k == 0: f = np.where(fy < 0.13, abs(ax_ - 0.034), abs(np.hypot(ax_, fy - 0.13) - 0.034)); hh += np.where((fy > 0.02) & (fy < 0.17), gr(f, 0.0004, 0.0012), 0)
        else: # welted hip pockets, the right one buttoned
            g = np.maximum(abs(ax_ - 0.118) - 0.066, abs(fy - 0.088) - 0.006); hh += np.where(g < 0.004, gr(abs(g), 0.0006, 0.0012), 0) + gr(np.maximum(abs(ax_ - 0.118) - 0.066, abs(fy - 0.088)), 0.0007, 0.001); dd_ *= 1 - 0.4 * np.exp(-(np.maximum(np.maximum(abs(ax_ - 0.118) - 0.066, abs(fy - 0.088)), 0) / 0.0015) ** 2)
        hg[mk] = hh; dk[mk] = dd_
    A = np.where(A > 0, A, 1); part['maps'] = (np.clip(0.55 + 0.5 * A, 0, 1.05) * dk, with_height(nm, hg, K), np.full((H, Wd), 0.82))
    ed = sewn[np.concatenate([E[f'e{k}_{n}'] for k in range(4) for n in ('hem', 'waist')])]; u = o.used; dd, ic = cKDTree(sewn).query(o.pos[u]); arm = np.isin(o.sj, bad[:-4] if False else [o.ji[n] for n in o.ji if any(s in n for s in ('arm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))]); aw = (arm * o.sw).sum(1)[u]
    part['hide'] = u[(dd < 0.09) & (cKDTree(ed).query(sewn)[0][ic] > 0.03) & (aw < 0.3)]; print('trousers', len(part['tri']), 'triangles'); return part
if __name__ == '__main__':
    p = trousers_part(sys.argv[1], sys.argv[2]); np.savez(sys.argv[3], **{k: v for k, v in p.items() if k != 'maps'}, light=p['maps'][0].astype('f4'), nmap=p['maps'][1].astype('f4'), rough=p['maps'][2].astype('f4'))
