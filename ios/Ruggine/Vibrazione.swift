// Il motorino del telefono. Il gioco chiede la vibrazione come in un browser: accesa, spenta, accesa... in millisecondi.
import CoreHaptics

final class Vibrazione {
    private var motore: CHHapticEngine?

    init() {
        guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else { return }
        motore = try? CHHapticEngine()
        motore?.playsHapticsOnly = true
        motore?.isAutoShutdownEnabled = true
        motore?.resetHandler = { [weak self] in try? self?.motore?.start() }
    }

    func fai(_ ms: [Double]) {
        guard let motore = motore, !ms.isEmpty else { return }
        var inizio: TimeInterval = 0
        var colpi: [CHHapticEvent] = []
        for (i, durata) in ms.enumerated() {
            let s = min(max(durata, 0), 400) / 1000
            if i % 2 == 0 && s > 0 {
                // un colpo corto è secco e leggero, uno lungo è pieno e cupo
                let forza = CHHapticEventParameter(parameterID: .hapticIntensity, value: Float(min(1, 0.35 + s * 8)))
                let taglio = CHHapticEventParameter(parameterID: .hapticSharpness, value: Float(max(0.15, 0.7 - s * 6)))
                if s < 0.03 {
                    colpi.append(CHHapticEvent(eventType: .hapticTransient, parameters: [forza, taglio], relativeTime: inizio))
                } else {
                    colpi.append(CHHapticEvent(eventType: .hapticContinuous, parameters: [forza, taglio], relativeTime: inizio, duration: s))
                }
            }
            inizio += s
        }
        guard !colpi.isEmpty, let schema = try? CHHapticPattern(events: colpi, parameters: []), let suona = try? motore.makePlayer(with: schema) else { return }
        try? motore.start()
        try? suona.start(atTime: CHHapticTimeImmediate)
    }
}
