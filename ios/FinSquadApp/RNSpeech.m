// Reads a text out with the phone's own voice (AVSpeechSynthesizer): nothing leaves the phone.
#import <React/RCTBridgeModule.h>
#import <AVFoundation/AVFoundation.h>

@interface RNSpeech : NSObject <RCTBridgeModule, AVSpeechSynthesizerDelegate>
@end

@implementation RNSpeech {
  AVSpeechSynthesizer *_synth;
  AVSpeechUtterance *_current;
  RCTPromiseResolveBlock _done;
}

RCT_EXPORT_MODULE(Speech)

+ (BOOL)requiresMainQueueSetup { return NO; }
- (dispatch_queue_t)methodQueue { return dispatch_get_main_queue(); }

// Resolves true when the text was read to its end, false when it was stopped.
- (void)finish:(BOOL)toTheEnd {
  RCTPromiseResolveBlock done = _done;
  _done = nil;
  _current = nil;
  if (done) done(@(toTheEnd));
}

RCT_EXPORT_METHOD(speak:(NSString *)text
                  language:(NSString *)language
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
  AVSpeechSynthesisVoice *voice = [AVSpeechSynthesisVoice voiceWithLanguage:language];
  // voiceWithLanguage falls back to the phone's language when it has none for this one.
  if (!voice || ![[voice.language substringToIndex:2] isEqualToString:[language substringToIndex:2]]) {
    reject(@"NO_VOICE", @"This phone has no voice for this language", nil);
    return;
  }
  if (!_synth) {
    _synth = [AVSpeechSynthesizer new];
    _synth.delegate = self;
  }
  [self finish:NO];
  [_synth stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];
  // Heard also with the ring switch on silent.
  [[AVAudioSession sharedInstance] setCategory:AVAudioSessionCategoryPlayback withOptions:AVAudioSessionCategoryOptionDuckOthers error:nil];
  AVSpeechUtterance *utterance = [AVSpeechUtterance speechUtteranceWithString:text];
  utterance.voice = voice;
  utterance.rate = AVSpeechUtteranceDefaultSpeechRate * 0.9;
  _current = utterance;
  _done = resolve;
  [_synth speakUtterance:utterance];
}

RCT_EXPORT_METHOD(stop) {
  [self finish:NO];
  [_synth stopSpeakingAtBoundary:AVSpeechBoundaryImmediate];
}

// An utterance stopped to make room for a new one reports late: only the current one settles the promise.
- (void)speechSynthesizer:(AVSpeechSynthesizer *)s didFinishSpeechUtterance:(AVSpeechUtterance *)u {
  if (u == _current) [self finish:YES];
}
- (void)speechSynthesizer:(AVSpeechSynthesizer *)s didCancelSpeechUtterance:(AVSpeechUtterance *)u {
  if (u == _current) [self finish:NO];
}

@end
