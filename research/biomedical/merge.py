"""把 a.json、b.json、c.json 合併成 src/data/pavilions/biomedical.json 與 companies.json。查證後修改分檔，再重跑本腳本。"""
import json, pathlib
R = pathlib.Path(__file__).resolve().parents[2]; H = R / 'research/biomedical'
a, b, c = (json.loads((H / f'{k}.json').read_text()) for k in 'abc')
LAYERS = ['discovery', 'clinical', 'cdmo', 'device', 'regenerative', 'diagnostics-digital', 'channel']
PARTS = 'support-vessel single-use-bag impeller drive sparger sensors gas-control feed-harvest exhaust-filter control-tower screening-lab clinical-ward bioreactor-hall chromatography fill-line mri-room implant-machining cell-cleanroom cryo-storage or-room data-center'.split()
pick = lambda key, ids: [next(x for f in (a, b, c) for x in f[key] if x['id'] == i) for i in ids]
q = a['quiz'] + b['quiz'] + c['quiz']
out = {'slug': 'biomedical', **{k: a[k] for k in ('title', 'tagline', 'intro')}, 'layers': pick('layers', LAYERS), 'parts': pick('parts', PARTS), 'tour': a['tour'], 'quiz': q,
       'glossary': a['glossary'] + b['glossary'] + c['glossary'], 'observe': a['observe'] + b['observe'] + c['observe'], 'sources': {**a['sources'], **b['sources'], **c['sources']}}
cos = {}
main = {x['id']: x for x in json.loads((R / 'src/data/companies.json').read_text())}
for f in (a, b, c):
    for x in f['companies']:
        if x['id'] in cos and cos[x['id']]['name']['en'] != x['name']['en']: print('英文名不一致', x['id'], cos[x['id']]['name']['en'], x['name']['en'])
        cos.setdefault(x['id'], x)
for i, x in cos.items():
    if i in main and main[i]['name']['en'] != x['name']['en']: print('以主檔英文名為準', i, main[i]['name']['en']); x['name']['en'] = main[i]['name']['en']
(R / 'src/data/pavilions/biomedical.json').write_text(json.dumps(out, ensure_ascii=False, indent=1)); (H / 'companies.json').write_text(json.dumps(list(cos.values()), ensure_ascii=False, indent=1))
print(len(cos), '家', len(q), '題', len(out['glossary']), '術語', len(out['observe']), '觀察；正解位置', [x['answer'] for x in q])
