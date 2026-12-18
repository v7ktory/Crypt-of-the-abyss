let context: AudioContext | undefined
let bus: GainNode | undefined
let volume = 0.8
export function master(value: number) {
  volume = value
  if (bus) bus.gain.value = value
}
export function mixer() {
  if (!context) {
    context = new AudioContext()
    bus = context.createGain()
    bus.gain.value = volume
    bus.connect(context.destination)
  }
  return { context, output: bus! }
}
document.addEventListener('visibilitychange', () => {
  if (context) void (document.hidden ? context.suspend() : context.resume()).catch(() => {})
})
