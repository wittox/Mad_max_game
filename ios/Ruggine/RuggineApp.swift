// Ruggine per iPhone e iPad: una finestra sola con il gioco a tutto schermo.
import SwiftUI

@main
struct RuggineApp: App {
    var body: some Scene {
        WindowGroup {
            Gioco()
                .ignoresSafeArea()
                .background(Color("Sfondo").ignoresSafeArea())
                .statusBarHidden()
                .persistentSystemOverlays(.hidden)   // niente barretta in basso mentre si gioca
                .defersSystemGestures(on: .all)      // i gesti dai bordi chiedono due passate: non si esce per sbaglio
        }
    }
}
