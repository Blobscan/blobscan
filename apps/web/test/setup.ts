// React warns that the environment does not support act(...) when this flag
// is not set. Set it for all the tests, so a test that renders with act does
// not have to stub it. vi.unstubAllGlobals() restores this value.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;
