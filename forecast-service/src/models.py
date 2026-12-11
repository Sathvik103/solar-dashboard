import torch
from torch import nn


class RNNForecaster(nn.Module):
    """LSTM/GRU encoder over the past window; MLP head that also sees the
    known-future features and emits all HORIZON steps at once."""

    def __init__(self, n_past, n_fut, horizon, cell="lstm", hidden=128, layers=2, dropout=0.1):
        super().__init__()
        rnn = {"lstm": nn.LSTM, "gru": nn.GRU}[cell]
        self.rnn = rnn(n_past, hidden, layers, batch_first=True, dropout=dropout)
        self.head = nn.Sequential(
            nn.Linear(hidden + n_fut * horizon, 256), nn.GELU(), nn.Dropout(dropout),
            nn.Linear(256, horizon),
        )

    def forward(self, past, fut):
        out, _ = self.rnn(past)
        return self.head(torch.cat([out[:, -1], fut.flatten(1)], dim=1))


class Seq2SeqRNN(nn.Module):
    """Encoder-decoder LSTM/GRU. The encoder reads the past window; its final
    state seeds a decoder that steps through the HORIZON future hours, reading
    each hour's own known/forecast features. A small per-hour head turns each
    decoder output (plus that hour's features, as a skip) into one prediction.
    Non-autoregressive: the decoder never consumes its own predictions."""

    def __init__(self, n_past, n_fut, cell="lstm", hidden=128, layers=2, dropout=0.1):
        super().__init__()
        rnn = {"lstm": nn.LSTM, "gru": nn.GRU}[cell]
        self.encoder = rnn(n_past, hidden, layers, batch_first=True, dropout=dropout)
        self.decoder = rnn(n_fut, hidden, layers, batch_first=True, dropout=dropout)
        self.out = nn.Sequential(nn.Linear(hidden + n_fut, 64), nn.GELU(), nn.Linear(64, 1))

    def forward(self, past, fut):
        _, state = self.encoder(past)
        dec, _ = self.decoder(fut, state)
        return self.out(torch.cat([dec, fut], dim=-1)).squeeze(-1)


class TransformerForecaster(nn.Module):
    """Encoder-only transformer. Past steps and future steps become one token
    sequence; future tokens only carry known features. Each future token
    predicts its own hour."""

    def __init__(self, n_past, n_fut, lookback, horizon, d_model=96, heads=4, layers=3, dropout=0.1):
        super().__init__()
        self.horizon = horizon
        self.past_proj = nn.Linear(n_past, d_model)
        self.fut_proj = nn.Linear(n_fut, d_model)
        self.pos = nn.Parameter(torch.randn(1, lookback + horizon, d_model) * 0.02)
        layer = nn.TransformerEncoderLayer(d_model, heads, 4 * d_model, dropout,
                                           batch_first=True, norm_first=True, activation="gelu")
        self.encoder = nn.TransformerEncoder(layer, layers, enable_nested_tensor=False)
        self.out = nn.Sequential(nn.LayerNorm(d_model), nn.Linear(d_model, 1))

    def forward(self, past, fut):
        tokens = torch.cat([self.past_proj(past), self.fut_proj(fut)], dim=1) + self.pos
        h = self.encoder(tokens)
        return self.out(h[:, -self.horizon:]).squeeze(-1)


def build_model(name, n_past, n_fut, lookback, horizon):
    if name in ("lstm", "gru"):
        return RNNForecaster(n_past, n_fut, horizon, cell=name)
    if name in ("lstm_s2s", "gru_s2s"):
        return Seq2SeqRNN(n_past, n_fut, cell=name.split("_")[0])
    if name == "transformer":
        return TransformerForecaster(n_past, n_fut, lookback, horizon)
    raise ValueError(name)
