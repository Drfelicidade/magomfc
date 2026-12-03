#!/usr/bin/env python3
"""Gera assets/tema-escuro.css: remapeia as utilidades claras do Tailwind (CDN) para o tema escuro
(ativado por assets/tema.js: automático via prefers-color-scheme, ou escolha manual). Rode: python3 scripts/gerar-tema-escuro.py"""
HUES = {'red':0,'orange':25,'amber':40,'yellow':50,'lime':85,'green':140,'emerald':160,'teal':175,
        'cyan':190,'sky':200,'blue':220,'indigo':240,'violet':262,'purple':275,'fuchsia':295,'pink':330,'rose':350}
# (sat%, lum%) por tom, no escuro
BG   = {50:(30,13), 100:(32,17), 200:(32,22), 300:(30,28)}
BGH  = {50:(30,13), 100:(32,17), 200:(32,22), 300:(30,28)}
TEXT = {900:(70,86), 800:(70,82), 700:(65,78), 600:(70,70), 500:(65,65)}
BORD = {100:(25,24), 200:(25,28), 300:(25,34)}
NEUTRO_BG = {'white':'#182329','gray-50':'#131d22','gray-100':'#0f171b','gray-200':'#22303a','gray-300':'#2f4049'}
NEUTRO_TX = {'gray-900':'#eef3f6','gray-800':'#e6edf1','gray-700':'#cfd9df','gray-600':'#b4c1ca','gray-500':'#98a8b3','gray-400':'#7d8f9b'}
NEUTRO_BD = {'gray-100':'#22303a','gray-200':'#2a3a43','gray-300':'#3a4d58','gray-400':'#4a5f6b'}
hsl = lambda h,s,l: f'hsl({h} {s}% {l}%)'
r = []
def rule(sel, prop, val): r.append(f'  {sel}{{{prop}:{val} !important}}')
for n,c in NEUTRO_BG.items():
    rule(f'.bg-{n}', 'background-color', c); rule(f'.hover\\:bg-{n}:hover', 'background-color', c)
for n,c in NEUTRO_TX.items():
    rule(f'.text-{n}', 'color', c)
for n,c in NEUTRO_BD.items():
    rule(f'.border-{n}', 'border-color', c); rule(f'.divide-{n} > :not([hidden]) ~ :not([hidden])', 'border-color', c)
for h,deg in HUES.items():
    for t,(s,l) in BG.items():
        rule(f'.bg-{h}-{t}', 'background-color', hsl(deg,s,l))
        rule(f'.hover\\:bg-{h}-{t}:hover', 'background-color', hsl(deg,s,min(l+4,40)))
    for t,(s,l) in TEXT.items():
        rule(f'.text-{h}-{t}', 'color', hsl(deg,s,l))
    for t,(s,l) in BORD.items():
        rule(f'.border-{h}-{t}', 'border-color', hsl(deg,s,l))
        rule(f'.ring-{h}-{t}', '--tw-ring-color', hsl(deg,s,l))
rule('.border-black', 'border-color', '#64748b')
rule('.bg-black', 'background-color', '#64748b')
# variantes translúcidas (bg-red-50/30, bg-white/60...) sobre fundos claros
for h,deg in HUES.items():
    for t,(s,l) in BG.items():
        if t <= 200: rule(f'[class*="bg-{h}-{t}/"]', 'background-color', f'hsl({deg} {s}% {l}% / .6)')
for t in (50,100,200):
    rule(f'[class*="bg-gray-{t}/"]', 'background-color', 'rgb(34 48 58 / .5)')
rule('[class*="bg-white/"]', 'background-color', 'rgb(24 35 41 / .7)')
rule('.border-black\\/10', 'border-color', 'rgb(255 255 255 / .12)')
# Classes próprias de páginas que fixam fundo claro (hex) no <style> da página: sem isto o texto claro do tema
# escuro fica sobre fundo claro e some (ex.: Mini-Mental, IVCF-20, PPS, risco gestacional, SNAP-IV, HEART).
CAIXAS = {'.question-item': hsl(230,18,15),
          '.result-box-green': hsl(160,32,14), '.risk-low': hsl(160,32,14), '.score-desatencao': hsl(160,32,14),
          '.result-box-yellow': hsl(40,32,14), '.risk-intermediate': hsl(40,32,14), '.score-hiperatividade': hsl(40,32,14),
          '.result-box-red': hsl(0,32,15), '.risk-high': hsl(0,32,15), '.score-oposicao': hsl(0,32,15)}
for sel,cor in CAIXAS.items():
    rule(sel, 'background-color', cor)
rule('.question-header', 'color', '#e6edf1')
rule('.toggle-radio:checked + div, .toggle-radio:checked + div *', 'color', '#fff')
# Botões de resposta feitos com input.peer + peer-checked:bg-*-600 (ex.: M-CHAT, GDS): as regras !important acima
# (.bg-gray-50, .border-gray-200) venciam o estado marcado do Tailwind e o botão selecionado ficava igual aos outros.
TW600 = {'red':'#dc2626','orange':'#ea580c','amber':'#d97706','yellow':'#ca8a04','lime':'#65a30d','green':'#16a34a',
         'emerald':'#059669','teal':'#0d9488','cyan':'#0891b2','sky':'#0284c7','blue':'#2563eb','indigo':'#4f46e5',
         'violet':'#7c3aed','purple':'#9333ea','fuchsia':'#c026d3','pink':'#db2777','rose':'#e11d48'}
for h,c in TW600.items():
    rule(f'.peer:checked ~ .peer-checked\\:bg-{h}-600', 'background-color', c)
    rule(f'.peer:checked ~ .peer-checked\\:border-{h}-600', 'border-color', c)
rule('.peer:checked ~ .peer-checked\\:text-white', 'color', '#fff')
# Chips de seguimento do M-CHAT: fundo branco fixo no <style> da página destoava do tema e, no hover (pink-50 escuro),
# o texto cinza-escuro sumia.
rule('.chip-inactive', 'background-color', '#182329')
rule('.chip-inactive', 'color', '#cfd9df')
rule('.chip-inactive', 'border-color', '#3a4d58')
css = '''/* GERADO por scripts/gerar-tema-escuro.py: não edite à mão.
   Tema escuro para as páginas com Tailwind (CDN). O link usa media="screen and (prefers-color-scheme: dark)"
   e assets/tema.js troca essa media para forçar o modo claro ou escuro (só em tela, não afeta a impressão). */
:root{color-scheme:dark}
  body{background-color:#0f171b !important;color:#e6edf1}
  input,select,textarea{background-color:#10181d !important;color:#e6edf1 !important;border-color:#3a4d58 !important}
  input::placeholder,textarea::placeholder{color:#7d8f9b !important}
  option{background:#182329;color:#e6edf1}
  hr{border-color:#2a3a43}
  table{color:inherit}
  a:not([class]){color:#7cc4ff}
''' + '\n'.join(r) + '\n'
open(__file__.replace('scripts/gerar-tema-escuro.py','assets/tema-escuro.css'),'w').write(css)
print(len(r),'regras')
