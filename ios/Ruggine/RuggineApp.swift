// Ruggine per iPhone: una finestra sola con il gioco a tutto schermo.
import SwiftUI

@main
struct RuggineApp: App {
    var body: some Scene {
        WindowGroup {
            Gioco()
                .ignoresSafeArea()
                .background(Color("Sfondo").ignoresSafeArea())
                .statusBarHidden()
                .defersSystemGestures(on: .all)   // i gesti dai bordi chiedono due passate: non si esce per sbaglio. Con la barretta nascosta del tutto iOS non lo farebbe
        }
    }
}
