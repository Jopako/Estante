// No Windows, não abre um terminal junto com a janela.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    estante_lib::rodar()
}
