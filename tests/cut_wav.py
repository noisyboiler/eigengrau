# Cut a segment [a,b] seconds from a WAV into another WAV: python3 cut_wav.py in.wav out.wav a b
import wave, sys
i = wave.open(sys.argv[1]); sr = i.getframerate(); a, b = float(sys.argv[3]), float(sys.argv[4])
i.setpos(int(a*sr)); fr = i.readframes(int((b-a)*sr))
o = wave.open(sys.argv[2], 'wb'); o.setnchannels(i.getnchannels()); o.setsampwidth(i.getsampwidth()); o.setframerate(sr); o.writeframes(fr); o.close()
