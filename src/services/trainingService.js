import * as tf from "@tensorflow/tfjs";


function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

async function imageToTensor(imageSrc, imageSize = 96) {
  const img = await loadImage(imageSrc);

  return tf.tidy(() => {
    return tf.browser
      .fromPixels(img)
      .resizeBilinear([imageSize, imageSize])
      .toFloat()
      .div(255);
  });
}

export async function prepareDataset(classes, imageSize = 96) {
  const validClasses = classes.filter(
    (item) => item.images && item.images.length > 0
  );

  if (validClasses.length < 2) {
    throw new Error("Mindestens zwei Klassen mit Bildern sind nötig.");
  }

  const classNames = validClasses.map((item) => item.name);

  const xsList = [];
  const ysList = [];

  for (let classIndex = 0; classIndex < validClasses.length; classIndex++) {
    const currentClass = validClasses[classIndex];

    for (const imageSrc of currentClass.images) {
      const imageTensor = await imageToTensor(imageSrc, imageSize);
      xsList.push(imageTensor);
      ysList.push(classIndex);
    }
  }

  if (xsList.length === 0) {
    throw new Error("Keine Trainingsbilder gefunden.");
  }
  tf.util.shuffleCombo(xsList, ysList);
  const xs = tf.stack(xsList);
  const ys = tf.oneHot(tf.tensor1d(ysList, "int32"), validClasses.length);

  xsList.forEach((tensor) => tensor.dispose());

  return {
    xs,
    ys,
    classNames,
    numClasses: validClasses.length,
    imageSize,
    sampleCount: ysList.length,
  };
}

export function createModel(imageSize, numClasses) {
  const model = tf.sequential();

  model.add(
    tf.layers.conv2d({
      inputShape: [imageSize, imageSize, 3],
      filters: 8,
      kernelSize: 3,
      activation: "relu",
    })
  );

  model.add(tf.layers.maxPooling2d({ poolSize: 2 }));

  model.add(
    tf.layers.conv2d({
      filters: 16,
      kernelSize: 3,
      activation: "relu",
    })
  );

  model.add(tf.layers.maxPooling2d({ poolSize: 2 }));
  model.add(tf.layers.flatten());
  model.add(tf.layers.dense({ units: 32, activation: "relu" }));
  model.add(tf.layers.dense({ units: numClasses, activation: "softmax" }));

  model.compile({
    optimizer: "adam",
    loss: "categoricalCrossentropy",
    metrics: ["accuracy"],
  });

  return model;
}

export async function trainModel(classes, options = {}) {
  const {
    imageSize = 96,
    epochs = 15,
    validationSplit = 0.1,
    onEpochEnd,
  } = options;

  const dataset = await prepareDataset(classes, imageSize);
  const model = createModel(dataset.imageSize, dataset.numClasses);

  const history = await model.fit(dataset.xs, dataset.ys, {
    epochs,
    shuffle: true,
    validationSplit,
    callbacks: {
      onEpochEnd: async (epoch, logs) => {
        console.log("EPOCH SERVICE:", epoch + 1, logs);

        if (onEpochEnd) {
          onEpochEnd(epoch, logs);
        }

        await tf.nextFrame();
      },
    },
  });
  dataset.xs.dispose();
  dataset.ys.dispose();
  console.log("Dataset fertig");
  return {
    model,
    history,
    classNames: dataset.classNames,
    sampleCount: dataset.sampleCount,
    imageSize: dataset.imageSize,
  };
}

export async function predictImage(model, imageSrc, classNames, imageSize = 95) {
  const img = await loadImage(imageSrc);

  const inputTensor = tf.tidy(() => {
    return tf.browser
      .fromPixels(img)
      .resizeBilinear([imageSize, imageSize])
      .toFloat()
      .div(255)
      .expandDims(0);
  });

  const prediction = model.predict(inputTensor);
  const probabilities = await prediction.data();

  inputTensor.dispose();
  prediction.dispose();

  const results = classNames.map((className, index) => ({
    className,
    probability: probabilities[index],
  }));

  results.sort((a, b) => b.probability - a.probability);

  return results;
}