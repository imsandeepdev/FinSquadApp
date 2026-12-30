/**
 * Center > group > member "Tap to sign" crashed: the pad read the touch inside a state updater, which runs after React has recycled
 * the event (nativeEvent null). The pad must read the point at once.
 */
import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import SignaturePad from '../src/common/components/SignaturePad';
import { ThemeProvider } from '../src/common/utils/provider/themeProvider';

const touch = { touchActive: true, startPageX: 0, startPageY: 0, startTimeStamp: 0, currentPageX: 0, currentPageY: 0, currentTimeStamp: 0, previousPageX: 0, previousPageY: 0, previousTimeStamp: 0 };
let time = 0;
/** Like React: the handler sees the event, then the event is emptied before the state updates run. A move needs a newer timestamp. */
const pooled = (x: number, y: number) =>
  ({ nativeEvent: { locationX: x, locationY: y }, touchHistory: { touchBank: [touch], numberActiveTouches: 1, indexOfSingleActiveTouch: 0, mostRecentTimeStamp: ++time } } as any);

test('drawing survives a recycled touch event and gives ink', async () => {
  const onChange = jest.fn();
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<ThemeProvider><SignaturePad mode="sign" onChange={onChange} /></ThemeProvider>);
  });
  const pad = tree.root.findAll(n => typeof n.props.onResponderGrant === 'function').pop()!;
  await ReactTestRenderer.act(async () => {
    const start = pooled(10, 10);
    pad.props.onResponderGrant(start);
    start.nativeEvent = null;
    for (const [x, y] of [[40, 20], [80, 35], [120, 50]]) {
      const move = pooled(x, y);
      pad.props.onResponderMove(move);
      move.nativeEvent = null;
    }
  });
  expect(tree.root.findAll(n => typeof n.props.d === 'string').pop()!.props.d).toBe('M10.0 10.0 L40.0 20.0 L80.0 35.0 L120.0 50.0 ');
  expect(onChange).toHaveBeenLastCalledWith(true);
  tree.unmount();
});
