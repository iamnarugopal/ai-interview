class PCMAudioProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const input = inputs[0];

    if (input && input[0]) {
      // must copy — the underlying buffer gets reused/cleared after this call
      const channelData = input[0].slice();
      this.port.postMessage(channelData);
    }

    // return true to keep the processor alive
    return true;
  }
}

registerProcessor("pcm-audio-processor", PCMAudioProcessor);
