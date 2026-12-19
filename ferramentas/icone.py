"""Desenha o ícone do app, pixel por pixel. Uso: python3 ferramentas/icone.py (precisa do Pillow)."""
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
K, ESC, MED, CLA, BRI = "#151a2e", "#0f4a44", "#1d7a6c", "#2f9c8a", "#7fd6c2"
OURO, OURO_E, PAG, PAG_E, FITA, FITA_E = "#f0b94f", "#b97a26", "#f6ecd2", "#cdb98c", "#d1495b", "#8f2a3e"
LETRAS = {
    "E": ["###", "#..", "##.", "#..", "###"], "S": ["###", "#..", "###", "..#", "###"], "T": ["###", ".#.", ".#.", ".#.", ".#."],
    "A": [".#.", "#.#", "###", "#.#", "#.#"], "N": ["#..#", "##.#", "#.##", "#..#", "#..#"],
}
GATO = ["#......#", "##....##", "########", "#.####.#", "########", "###..###", ".######."]


class Tela:
    def __init__(s, n): s.i = Image.new("RGBA", (n, n)); s.n = n
    def p(s, x, y, c):
        if 0 <= x < s.n and 0 <= y < s.n: s.i.putpixel((x, y), tuple(int(c[k:k + 2], 16) for k in (1, 3, 5)) + (255,))
    def r(s, x, y, w, h, c):
        for a in range(x, x + w):
            for b in range(y, y + h): s.p(a, b, c)
    def m(s, x, y, mapa, c):
        for b, l in enumerate(mapa):
            for a, ch in enumerate(l):
                if ch == "#": s.p(x + a, y + b, c)


def livro(n, lomb, capa, alt, sobe, x0, y0, borda):
    """Livro em pé, visto de lado: lombada à esquerda, capa à direita e as páginas em cima, recuando `sobe` linhas."""
    t = Tela(n)
    L, C = lomb, capa
    # páginas, vistas de cima: um paralelogramo que anda para a direita
    for k in range(sobe + 1):
        y = y0 + sobe - k
        t.r(x0 + k, y, L + C - 1, 1, K)
        if 0 < k < sobe: t.r(x0 + k + 1, y, L + C - 3, 1, PAG if k % 2 else PAG_E)
    # contracapa, atrás das páginas
    t.r(x0 + sobe, y0, L + C - 1, borda, K)
    topo = y0 + sobe
    # lateral direita das páginas
    for k in range(1, sobe + 1):
        t.r(x0 + L + C - 1 + k - 1, topo - k + 1, 1, alt, K if k == sobe else (PAG if k % 2 else PAG_E))
        t.p(x0 + L + C - 1 + k - 1, topo - k + alt, K); t.p(x0 + L + C - 1 + k - 1, topo - k, K)
    # frente: lombada e capa
    t.r(x0, topo, L + C, alt, K)
    t.r(x0 + borda, topo + borda, L - borda, alt - 2 * borda, ESC)
    t.r(x0 + L + borda - 1, topo + borda, C - 2 * borda + 1, alt - 2 * borda, MED)
    return t, topo


def grande():
    t, y = livro(64, 12, 38, 50, 6, 4, 3, 1)
    # lombada: luz, nervuras e filetes
    t.r(6, y + 1, 2, 48, MED)
    for k in (5, 9, 38, 42): t.r(5, y + k, 11, 2, OURO); t.r(5, y + k + 2, 11, 1, OURO_E)
    t.m(8, y + 21, ["..#..", ".###.", "#####", ".###.", "..#.."], OURO)
    # capa: luz, dobra e moldura dourada
    t.r(16, y + 1, 1, 48, K); t.r(17, y + 1, 2, 48, ESC); t.r(19, y + 1, 34, 1, CLA); t.r(52, y + 1, 1, 48, ESC); t.r(19, y + 48, 34, 1, ESC)
    x, l, a = 20, 32, 46
    t.r(x, y + 2, l - 1, 1, OURO); t.r(x, y + a, l - 1, 1, OURO_E); t.r(x, y + 2, 1, a - 1, OURO); t.r(x + l - 2, y + 2, 1, a - 1, OURO_E)
    # título: 7 letras
    cx = x + 2
    t.r(x + 1, y + 5, l - 3, 9, K)
    for ch in "ESTANTE":
        t.m(cx, y + 7, LETRAS[ch], OURO); cx += len(LETRAS[ch][0]) + 1
    # estantezinha com livros e o gato
    base = y + 38
    cores = [(FITA, FITA_E), (PAG, PAG_E), (OURO, OURO_E), ("#4f7fc4", "#2c4f8a"), (BRI, CLA)]
    bx = x + 3
    for (c, e), (w, h) in zip(cores, [(3, 15), (3, 12), (4, 17), (2, 13), (3, 10)]):
        t.r(bx, base - h, w, h, c); t.r(bx + w - 1, base - h, 1, h, e); t.r(bx, base - h + 2, w, 1, e); bx += w
    t.m(bx + 1, base - 7, GATO, K); t.p(bx + 2, base - 4, OURO); t.p(bx + 7, base - 4, OURO)
    t.r(x + 2, base, l - 5, 2, OURO_E); t.r(x + 2, base, l - 5, 1, OURO)
    return t.i


def pequeno():
    """Para 32 e 16 px: sem o nome, que não daria para ler."""
    t, y = livro(32, 6, 18, 25, 4, 2, 1, 1)
    t.r(3, y + 1, 1, 23, MED); t.r(3, y + 4, 5, 2, OURO); t.r(3, y + 19, 5, 2, OURO)
    t.r(8, y + 1, 1, 23, ESC); t.r(9, y + 1, 15, 1, CLA)
    t.r(10, y + 4, 13, 3, OURO)
    for x, w, h, c in ((10, 2, 8, FITA), (12, 3, 10, PAG), (15, 2, 7, BRI), (17, 3, 9, OURO), (20, 2, 6, FITA)): t.r(x, y + 19 - h, w, h, c)
    t.r(10, y + 19, 13, 1, K)
    return t.i


def main():
    g, p = grande(), pequeno()
    s = RAIZ / "src-tauri" / "icons"
    s.mkdir(parents=True, exist_ok=True)
    amp = lambda i, n: i.resize((n, n), Image.NEAREST)
    amp(p, 32).save(s / "32x32.png")
    for n, nome in ((64, "64x64"), (128, "128x128"), (256, "128x128@2x"), (512, "icon")): amp(g, n).save(s / f"{nome}.png")
    p16 = p.resize((16, 16), Image.BOX)
    amp(g, 256).save(s / "icon.ico", append_images=[p16, p, amp(g, 64), amp(g, 128)], sizes=[(16, 16), (32, 32), (64, 64), (128, 128), (256, 256)])
    (RAIZ / "public").mkdir(exist_ok=True)
    p.save(RAIZ / "public" / "icone.png")


if __name__ == "__main__":
    main()
